export const UTF8_BOM = '\uFEFF';

export const withUtf8Bom = value => {
  const csv = String(value ?? '');
  return csv.startsWith(UTF8_BOM) ? csv : `${UTF8_BOM}${csv}`;
};
