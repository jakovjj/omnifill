export const normalizePersonNamePart = value => {
  const name = String(value ?? '')
    .replace(/,+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return name || null;
};

export const splitPersonName = value => {
  const parts = (normalizePersonNamePart(value) || '').split(' ').filter(Boolean);
  const lastName = parts.length > 1 ? parts.pop() : '';
  return {
    firstName: parts.join(' '),
    lastName,
  };
};
