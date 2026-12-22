const normalizedWords = value => String(value || '')
  .normalize('NFKD')
  .replace(/\p{M}/gu, '')
  .toLocaleLowerCase('en')
  .match(/[\p{L}\p{N}]+/gu) || [];

const numberParts = value => String(value || '').match(/\p{N}+/gu) || [];

const STREET_WORD_ALIASES = new Map(Object.entries({
  st:'street', rd:'road', ave:'avenue', av:'avenue', blvd:'boulevard',
  dr:'drive', ln:'lane', ct:'court', cir:'circle', hwy:'highway',
  pkwy:'parkway', pl:'place', ter:'terrace', trl:'trail', way:'way',
  str:'strasse', strasse:'strasse', 'straße':'strasse',
  ul:'ulica', ulica:'ulica',
  koz:'koz', arok:'arok', utca:'utca', ut:'ut',
  n:'north', s:'south', e:'east', w:'west', ne:'northeast', nw:'northwest',
  se:'southeast', sw:'southwest',
}));

const canonicalStreetWords = value => normalizedWords(value)
  .map(word => STREET_WORD_ALIASES.get(word) || word);

// Picks the formatted-address segment that actually contains the matched
// route (and street number, if any), since Google's segment order varies by
// locale (US: "100 Example St, ..." vs many EU countries: "..., Příkladová 12/34, ...").
export const googlePlacesLocalizedStreetLine = ({ formatted = '', streetNumber = '', route = '' }) => {
  const routeWords = canonicalStreetWords(route);
  const streetNumbers = numberParts(streetNumber);
  const formattedStreet = String(formatted || '').split(',').map(segment => segment.trim()).find(segment => {
    const formattedWords = new Set(canonicalStreetWords(segment));
    const formattedHasRoute = routeWords.length > 0 && routeWords.every(word => formattedWords.has(word));
    const formattedNumbers = numberParts(segment);
    const formattedHasStreetNumber = !streetNumbers.length
      || streetNumbers.some(number => formattedNumbers.includes(number));
    return formattedHasRoute && formattedHasStreetNumber;
  });
  return formattedStreet || [streetNumber, route].filter(Boolean).join(' ');
};
