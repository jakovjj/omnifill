// Loaded with NODE_OPTIONS=--import in tests, so the Ops Agent chat runs without the real model.
// The message says what the model does: "CALL <tool> <json>" calls a tool, "FAIL" gives no answer, anything else is answered with
// what the model was given.
const realFetch = globalThis.fetch;
const answer = data => new Response(JSON.stringify(data), { status:200, headers:{ 'content-type':'application/json' } });

globalThis.fetch = async (url, options) => {
  if (!String(url).startsWith('https://api.openai.com/')) return realFetch(url, options);
  if (String(url).endsWith('/moderations')) return answer({ results:[{ flagged:false }] });
  const { input } = JSON.parse(options.body);
  const seen = JSON.parse(input[1].content);
  const last = input.at(-1);
  if (seen.message === 'FAIL') return new Response('{}', { status:500 });
  const call = seen.message.match(/^CALL (\w+) (.*)$/s);
  if (call && last.type !== 'function_call_output') {
    return answer({ output:[{ type:'function_call', call_id:'1', name:call[1], arguments:call[2] }] });
  }
  const reply = call ? last.output : JSON.stringify({ page:seen.exportRulesPageOf, format:seen.fileFormatPageOf, formatOf:seen.chatIsAboutFileFormatOf, memories:seen.businessMemories.map(item => item.content), rules:seen.accountContext.routing?.rules, warehouse:seen.accountContext.warehouse, tools:JSON.parse(options.body).tools?.map(tool => tool.name) });
  return answer({ output_text:JSON.stringify({ reply, actions:[], suggestions:[] }) });
};
