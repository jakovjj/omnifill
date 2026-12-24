import { randomBytes } from 'node:crypto';
import { candidateFromAddressValidation, candidateFromPlace, compareAddressCandidate, isValidCoordinatePair, localeProfile, normalizeAddressInput } from './address-resolution.js';

const clean = (value, limit = 300) => String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, limit);
const compactObject = value => Object.fromEntries(Object.entries(value).filter(([, field]) => field !== undefined && field !== null && field !== ''));

export const createGoogleAddressProvider = ({ apiKey, referer = '', fetchImpl = fetch, onError = () => {} }) => {
  const placesHeaders = fieldMask => ({ 'Content-Type':'application/json', 'X-Goog-Api-Key':apiKey,
    'X-Goog-FieldMask':fieldMask, ...(referer ? { Referer:referer } : {}) });
  const parseResponse = async (response, stage) => {
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      onError(stage, response.status, data);
      throw new Error(`${stage} unavailable`);
    }
    return data;
  };
  const validate = async (order, previousResponseId = '') => {
    const country = clean(order.country, 2).toUpperCase();
    const addressLines = [clean(order.address_line1), clean(order.address_line2)].filter(Boolean);
    const response = await fetchImpl(`https://addressvalidation.googleapis.com/v1:validateAddress?key=${encodeURIComponent(apiKey)}`, {
      method:'POST', headers:{ 'Content-Type':'application/json', ...(referer ? { Referer:referer } : {}) },
      body:JSON.stringify({ address:compactObject({ regionCode:/^[A-Z]{2}$/.test(country) ? country : undefined,
        postalCode:clean(order.postal_code), administrativeArea:clean(order.state), locality:clean(order.city),
        addressLines }), enableUspsCass:['US','PR'].includes(country),
        ...(previousResponseId ? { previousResponseId } : {}) }),
    });
    const data = await parseResponse(response, 'address validation');
    return { responseId:clean(data.responseId, 80), result:data.result, candidate:candidateFromAddressValidation(data.result) };
  };
  const autocompleteCandidates = async order => {
    const country = clean(order.country, 2).toUpperCase();
    const query = [order.address_line1, order.city, order.state, order.postal_code, country].map(clean).filter(Boolean).join(', ');
    const sessionToken = randomBytes(16).toString('hex');
    const response = await fetchImpl('https://places.googleapis.com/v1/places:autocomplete', {
      method:'POST', headers:placesHeaders('suggestions.placePrediction.placeId'),
      body:JSON.stringify({ input:query, languageCode:localeProfile(country).languageCode, regionCode:country,
        includedRegionCodes:[country], sessionToken }),
    });
    const data = await parseResponse(response, 'address autocomplete');
    const ids = (data.suggestions || []).map(item => clean(item?.placePrediction?.placeId, 180)).filter(Boolean).slice(0, 3);
    const candidates = [];
    for (const placeId of ids) {
      try {
        const url = new URL(`https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}`);
        url.searchParams.set('sessionToken', sessionToken);
        const details = await parseResponse(await fetchImpl(url, { headers:placesHeaders('id,formattedAddress,addressComponents,location,types') }), 'place details');
        candidates.push(candidateFromPlace(details));
      } catch {}
    }
    return candidates;
  };
  const textSearchCandidates = async order => {
    const country = clean(order.country, 2).toUpperCase();
    const query = [order.address_line1, order.city, order.state, order.postal_code, country].map(clean).filter(Boolean).join(', ');
    const response = await fetchImpl('https://places.googleapis.com/v1/places:searchText', {
      method:'POST', headers:placesHeaders('places.id,places.formattedAddress,places.addressComponents,places.location,places.types'),
      body:JSON.stringify({ textQuery:query, languageCode:localeProfile(country).languageCode, regionCode:country, maxResultCount:3 }),
    });
    const data = await parseResponse(response, 'text search');
    return (data.places || []).map(place => candidateFromPlace(place, 'text_search'));
  };
  const collectCandidates = async (order, previousResponseId = '') => {
    const candidates = []; const errors = []; let responseId = '';
    try {
      const validation = await validate(order, previousResponseId);
      responseId = validation.responseId;
      if (validation.candidate) candidates.push(validation.candidate);
    } catch (error) { errors.push({ stage:'address_validation', message:error.message }); }
    const input = normalizeAddressInput(order);
    const first = candidates[0] || null;
    const validationComparison = first ? compareAddressCandidate(input, first) : null;
    const hasCoords = isValidCoordinatePair(first?.location?.lat, first?.location?.lng);
    // Stop after 1 API call whenever Address Validation already found a valid
    // delivery pin on the map without a street-type or house-number conflict.
    const validationResolvedOnMap = !!first
      && !first.quality?.invalid
      && !first.quality?.reviewRequired
      // One more look decides whether an unconfirmed postal code is the right one.
      && !first.quality?.postalUnconfirmed
      && hasCoords
      && validationComparison?.country === 'exact'
      && validationComparison?.streetType !== 'conflict'
      && validationComparison?.houseNumber !== 'different'
      && validationComparison?.postcode === 'exact'
      && (validationComparison?.city === 'exact' || validationComparison?.streetIdentity === 'exact');
    // Single-call Places Text Search fallback for weird/rural/named-house
    // addresses (e.g. UK hamlets) or countries where Address Validation failed
    // to pinpoint the location on a map. Replaces the old 4-call autocomplete +
    // 3x details cascade with 1 call.
    if (!validationResolvedOnMap) {
      try { candidates.push(...await textSearchCandidates(order)); }
      catch (error) { errors.push({ stage:'text_search', message:error.message }); }
    }
    return { candidates, errors, responseId };
  };
  return { validate, autocompleteCandidates, textSearchCandidates, collectCandidates };
};
