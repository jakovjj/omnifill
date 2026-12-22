'use strict';

for (const blockedName of [
  'fetch',
  'XMLHttpRequest',
  'WebSocket',
  'EventSource',
  'importScripts',
  'indexedDB',
  'caches',
  'BroadcastChannel',
  'Worker',
  'SharedWorker',
]) {
  try {
    Object.defineProperty(globalThis, blockedName, {
      value:undefined,
      configurable:false,
      writable:false,
    });
  } catch {}
}

const cleanCustomColumnValue = value => {
  if (value === null || value === undefined) return '';
  if (typeof value === 'object') {
    try { return JSON.stringify(value); }
    catch { return String(value); }
  }
  return String(value);
};

const customColumnHelpers = Object.freeze({
  coalesce:(...values) => values.find(value => value !== null && value !== undefined && value !== '') ?? '',
  upper:value => String(value ?? '').toUpperCase(),
  lower:value => String(value ?? '').toLowerCase(),
  money:(amount, currency = '') => amount === null || amount === undefined || amount === ''
    ? ''
    : String(amount) + (currency ? ' ' + String(currency).toUpperCase() : ''),
  number:value => {
    if (typeof value === 'number') return value;
    const normalized = String(value ?? '').trim().replace(',', '.').replace(/[^0-9.+-]/g, '');
    return normalized ? Number(normalized) : Number.NaN;
  },
});

globalThis.onmessage = event => {
  const { runId, definitions, orders } = event.data || {};
  const compiled = (Array.isArray(definitions) ? definitions : []).map(definition => {
    try {
      return {
        id:String(definition?.id || ''),
        label:String(definition?.label || ''),
        execute:new Function('order', 'helpers', 'columns', `"use strict";\n${String(definition?.code || '')}`),
      };
    } catch (error) {
      return { error:String(error?.message || error).slice(0, 240) };
    }
  });
  const results = (Array.isArray(orders) ? orders : []).map(order => {
    const columns = {};
    return compiled.map(entry => {
      if (entry.error) return { value:'Code error', error:entry.error };
      try {
        const rawValue = entry.execute(Object.freeze({ ...order }), customColumnHelpers, Object.freeze({ ...columns }));
        columns[entry.id] = rawValue;
        columns[entry.label] = rawValue;
        columns[entry.label.toLowerCase()] = rawValue;
        return { value:cleanCustomColumnValue(rawValue) };
      } catch (error) {
        return { value:'Code error', error:String(error?.message || error).slice(0, 240) };
      }
    });
  });
  globalThis.postMessage({ runId, results });
};
