// Minimal stateless Model Context Protocol server (Streamable HTTP transport,
// JSON responses only). Each POST carries one JSON-RPC message (or a batch);
// no server-side session is kept, so any API process can answer any request.

const MCP_SUPPORTED_PROTOCOL_VERSIONS = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05'];
const MCP_LATEST_PROTOCOL_VERSION = MCP_SUPPORTED_PROTOCOL_VERSIONS[0];

const JSONRPC_PARSE_ERROR = -32700;
const JSONRPC_INVALID_REQUEST = -32600;
const JSONRPC_METHOD_NOT_FOUND = -32601;
const JSONRPC_INVALID_PARAMS = -32602;
const JSONRPC_INTERNAL_ERROR = -32603;

class McpToolError extends Error {
  constructor(message, data = null) {
    super(message);
    this.name = 'McpToolError';
    this.data = data;
  }
}

const rpcResult = (id, result) => ({ jsonrpc: '2.0', id, result });
const rpcError = (id, code, message, data) => ({
  jsonrpc: '2.0',
  id: id ?? null,
  error: { code, message, ...(data === undefined ? {} : { data }) },
});

const isRequest = message => message && typeof message === 'object' && typeof message.method === 'string' && Object.prototype.hasOwnProperty.call(message, 'id');
const isNotification = message => message && typeof message === 'object' && typeof message.method === 'string' && !Object.prototype.hasOwnProperty.call(message, 'id');

const negotiateProtocolVersion = requested => (
  MCP_SUPPORTED_PROTOCOL_VERSIONS.includes(requested) ? requested : MCP_LATEST_PROTOCOL_VERSION
);

const MAX_TOOL_TEXT_CHARS = 120_000;

// Wraps whatever a tool returned into an MCP CallToolResult.
const toToolResult = value => {
  if (value && typeof value === 'object' && Array.isArray(value.content)) return value;
  const text = typeof value === 'string' ? value : JSON.stringify(value, null, 2);
  const truncated = text.length > MAX_TOOL_TEXT_CHARS;
  const result = {
    content: [{
      type: 'text',
      text: truncated
        ? `${text.slice(0, MAX_TOOL_TEXT_CHARS)}\n\n[Truncated ${text.length - MAX_TOOL_TEXT_CHARS} characters. Narrow the request with filters, limit, or offset.]`
        : text,
    }],
  };
  if (!truncated && value && typeof value === 'object' && !Array.isArray(value)) result.structuredContent = value;
  return result;
};

const createMcpServer = ({ serverInfo, instructions = '', listTools, callTool }) => {
  const handleMessage = async (message, ctx) => {
    if (isNotification(message)) return null;
    if (!isRequest(message) || message.jsonrpc !== '2.0') {
      if (message && typeof message === 'object' && ('result' in message || 'error' in message)) return null;
      return rpcError(message?.id, JSONRPC_INVALID_REQUEST, 'Invalid JSON-RPC request');
    }

    const { id, method } = message;
    const params = message.params && typeof message.params === 'object' ? message.params : {};
    try {
      switch (method) {
        case 'initialize':
          return rpcResult(id, {
            protocolVersion: negotiateProtocolVersion(params.protocolVersion),
            capabilities: { tools: { listChanged: false } },
            serverInfo,
            ...(instructions ? { instructions } : {}),
          });
        case 'ping':
          return rpcResult(id, {});
        case 'tools/list':
          return rpcResult(id, { tools: await listTools(ctx) });
        case 'tools/call': {
          const name = typeof params.name === 'string' ? params.name : '';
          const args = params.arguments && typeof params.arguments === 'object' && !Array.isArray(params.arguments) ? params.arguments : {};
          const tools = await listTools(ctx);
          if (!tools.some(tool => tool.name === name)) {
            return rpcError(id, JSONRPC_INVALID_PARAMS, `Unknown tool: ${name || '(missing name)'}`);
          }
          try {
            return rpcResult(id, toToolResult(await callTool(name, args, ctx)));
          } catch (err) {
            if (err instanceof McpToolError) {
              return rpcResult(id, { isError: true, content: [{ type: 'text', text: err.message }] });
            }
            throw err;
          }
        }
        case 'resources/list':
          return rpcResult(id, { resources: [] });
        case 'resources/templates/list':
          return rpcResult(id, { resourceTemplates: [] });
        case 'prompts/list':
          return rpcResult(id, { prompts: [] });
        default:
          return rpcError(id, JSONRPC_METHOD_NOT_FOUND, `Method not found: ${method}`);
      }
    } catch (err) {
      ctx?.onError?.(err, message);
      return rpcError(id, JSONRPC_INTERNAL_ERROR, 'Internal error while handling the request');
    }
  };

  // Express-compatible POST handler. Expects express.json() to have parsed the body.
  const handleHttpPost = async (req, res, ctx) => {
    const body = req.body;
    if (!body || typeof body !== 'object') {
      return res.status(400).json(rpcError(null, JSONRPC_PARSE_ERROR, 'Expected a JSON-RPC message body'));
    }
    const messages = Array.isArray(body) ? body : [body];
    if (!messages.length) return res.status(400).json(rpcError(null, JSONRPC_INVALID_REQUEST, 'Empty batch'));

    const responses = [];
    for (const message of messages) {
      const response = await handleMessage(message, ctx);
      if (response) responses.push(response);
    }
    if (!responses.length) return res.status(202).end();
    const initialize = messages.find(message => message?.method === 'initialize');
    if (initialize) {
      const version = responses.find(response => response.id === initialize.id)?.result?.protocolVersion;
      if (version) res.setHeader('MCP-Protocol-Version', version);
    }
    return res.status(200).json(Array.isArray(body) ? responses : responses[0]);
  };

  return { handleMessage, handleHttpPost };
};

export {
  MCP_SUPPORTED_PROTOCOL_VERSIONS,
  MCP_LATEST_PROTOCOL_VERSION,
  McpToolError,
  createMcpServer,
  toToolResult,
  rpcError,
};
