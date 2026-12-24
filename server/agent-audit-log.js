import { AGENT_SCOPE_BY_ID } from './agent-permissions.js';

// The audit log in Settings, AI: every change an AI app or the Ops Agent made or asked for,
// and every change to what they may do. Reads are left out, they would bury the rest.
export const AUDIT_LOG_PAGE = 50;

const ACCESS_EVENTS = ['agent.settings', 'agent.token', 'agent.memory', 'agent.blocked', 'agent.limit'];
const RESULT_FILTERS = {
  done: { actions: `COALESCE(execution_status, '') = 'succeeded'`, access: `event_type IN ('agent.settings', 'agent.token', 'agent.memory')` },
  notdone: { actions: `COALESCE(execution_status, '') <> 'succeeded'`, access: `event_type IN ('agent.blocked', 'agent.limit')` },
};

const parse = value => { try { return JSON.parse(value) || {}; } catch { return {}; } };

// The stored reason names the permission by its id, the owner knows it by its label.
const blockedReason = reason => {
  const scope = AGENT_SCOPE_BY_ID.get(reason.match(/the "([a-z.]+)" permission/)?.[1]);
  return scope ? `“${scope.label}” is not allowed` : reason.replace('the human owner', 'the owner');
};

export const describeAccessEvent = row => {
  const message = String(row.message || '');
  const base = { id: `access-${row.id}`, kind: 'access', at: row.created_at, by: 'You' };
  if (row.event_type === 'agent.settings') {
    const { enabled, maxActionsPerDay } = parse(row.metadata_json);
    return { ...base, title: 'Changed AI permissions', note: `AI apps ${enabled ? 'on' : 'off'}${maxActionsPerDay ? `, up to ${maxActionsPerDay} changes a day` : ''}` };
  }
  if (row.event_type === 'agent.token') {
    const name = message.match(/^(?:Connected (.+) through OAuth|(?:Created|Revoked) agent token for (.+)|(.+) disconnected itself)\.$/)?.slice(1).find(Boolean) || 'An AI app';
    return { ...base, title: row.status === 'revoked' ? `Removed ${name}` : `Connected ${name}`, by: / disconnected itself\.$/.test(message) ? name : 'You' };
  }
  if (row.event_type === 'agent.memory') return { ...base, by: 'Omnifill Ops Agent', title: row.status === 'deleted' ? 'Removed something from its memory' : 'Added something to its memory', note: message };
  const blocked = message.match(/^(.+?) was blocked from (\S+ \S+): (.*)$/s);
  if (blocked) return { ...base, by: blocked[1], title: 'Tried something not allowed', note: blockedReason(blocked[3]), stopped: true };
  return { ...base, by: message.match(/limit reached for (.+)\.$/)?.[1] || 'An AI app', title: 'Reached the daily limit of changes', stopped: true };
};

// The agent name is only part of the message in agent_activity_logs.
const byAgent = `(message = ? || ' disconnected itself.' OR substr(message, 1, length(?) + 18) = ? || ' was blocked from '
  OR message = 'Daily agent action limit reached for ' || ? || '.' OR (event_type = 'agent.memory' AND ? = 'Omnifill Ops Agent'))`;
const byOwner = `(event_type = 'agent.settings' OR (event_type = 'agent.token' AND message NOT LIKE '% disconnected itself.'))`;
export const AUDIT_LOG_OWNER = '@you';

// Both tables mixed by time. A successful result can hold a whole CSV file, so only its start is read.
export const readAuditLog = (db, { userId, columns, serialize, agent = '', result = '', offset = 0 }) => {
  const filter = RESULT_FILTERS[result] || { actions: '1 = 1', access: '1 = 1' };
  const parts = [];
  const values = [];
  if (filter.actions && agent !== AUDIT_LOG_OWNER) {
    parts.push(`SELECT 'action' AS kind, id, COALESCE(executed_at, reviewed_at, requested_at) AS at FROM agent_action_requests
      WHERE user_id = ? AND status <> 'pending' AND ${filter.actions}${agent ? ' AND agent_name = ?' : ''}`);
    values.push(userId, ...(agent ? [agent] : []));
  }
  if (filter.access) {
    parts.push(`SELECT 'access' AS kind, id, created_at AS at FROM agent_activity_logs
      WHERE user_id = ? AND event_type IN (${ACCESS_EVENTS.map(type => `'${type}'`).join(', ')}) AND ${filter.access}${!agent ? '' : agent === AUDIT_LOG_OWNER ? ` AND ${byOwner}` : ` AND ${byAgent}`}`);
    values.push(userId, ...(agent && agent !== AUDIT_LOG_OWNER ? Array(5).fill(agent) : []));
  }
  const agents = db.prepare(`SELECT DISTINCT agent_name AS name FROM agent_action_requests WHERE user_id = ? AND status <> 'pending' ORDER BY agent_name`).all(userId).map(row => row.name);
  if (!parts.length) return { entries: [], total: 0, agents };

  const union = parts.join(' UNION ALL ');
  const { total } = db.prepare(`SELECT COUNT(*) AS total FROM (${union})`).get(...values);
  const action = db.prepare(`SELECT ${columns.replace(/\bresult_json\b/, `CASE WHEN execution_status = 'succeeded' THEN substr(result_json, 1, 2000) ELSE result_json END AS result_json`)} FROM agent_action_requests WHERE id = ? AND user_id = ?`);
  const access = db.prepare(`SELECT id, event_type, status, message, metadata_json, created_at FROM agent_activity_logs WHERE id = ? AND user_id = ?`);
  const entries = db.prepare(`SELECT kind, id, at FROM (${union}) ORDER BY at DESC, kind, id DESC LIMIT ${AUDIT_LOG_PAGE} OFFSET ?`)
    .all(...values, offset)
    .map(row => row.kind === 'access'
      ? describeAccessEvent(access.get(row.id, userId))
      : { ...serialize(action.get(row.id, userId)), id: `action-${row.id}`, kind: 'action', at: row.at });
  return { entries, total, agents };
};
