import { AGENT_SCOPE_BY_ID } from './agent-permissions.js';

// How the owner wants the in-app Ops Agent to behave. The defaults add nothing to a request,
// so an account that never opened these settings gets the same answers as before.
export const OPS_AGENT_ANSWER_LENGTHS = ['short', 'normal', 'detailed'];
export const OPS_AGENT_SETTINGS_DEFAULTS = { suggestions: true, steps: true, learns: true, answerLength: 'normal' };

export const normalizeOpsAgentSettings = (value, current = OPS_AGENT_SETTINGS_DEFAULTS) => {
  const input = value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  const flag = key => (typeof input[key] === 'boolean' ? input[key] : current[key]);
  return {
    suggestions: flag('suggestions'),
    steps: flag('steps'),
    learns: flag('learns'),
    answerLength: OPS_AGENT_ANSWER_LENGTHS.includes(input.answerLength) ? input.answerLength : current.answerLength,
  };
};

// Sent with the message, never in the fixed context, which OpenAI caches for every account.
export const opsAgentPreferenceNotes = settings => [
  settings.answerLength === 'short' && 'Answer in one or two sentences. Use a list only when the user asks for one, but never leave out a problem, a warning, or something that needs approval.',
  settings.answerLength === 'detailed' && 'Give fuller answers: include the numbers, orders, and reasons behind what you say.',
  !settings.learns && 'Saving business memory is turned off. If the user asks you to remember something, say they can write it down in Settings, under AI, in "Ops Agent memory".',
].filter(Boolean);

export const opsAgentToolsFor = (settings, tools) => (
  settings.learns ? tools : tools.filter(tool => tool.name !== 'omnifill_save_business_memory')
);

export const opsAgentResponseSchema = (settings, schema) => {
  if (settings.suggestions) return schema;
  const { suggestions, ...properties } = schema.properties;
  return { ...schema, required: schema.required.filter(key => key !== 'suggestions'), properties };
};

export const opsAgentScopePolicies = (policies, allowedScopes) => Object.fromEntries(
  Object.entries(policies).map(([id, mode]) => [id, allowedScopes.includes(id) || AGENT_SCOPE_BY_ID.get(id)?.access === 'read' ? mode : 'approve']),
);
