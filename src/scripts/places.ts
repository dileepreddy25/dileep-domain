/** Names the country or ocean at a point, for the space station tracker. */

const PLACES = 'https://api.wheretheiss.at/v1/coordinates/';
const countryNames = new Intl.DisplayNames('en', { type: 'region' });
const NAMES_WITH_THE = new Set(['AE', 'BS', 'CF', 'DO', 'GB', 'GM', 'KM', 'MH', 'MV', 'NL', 'PH', 'SB', 'US']);

/** Seas that are closed in by land, where the nearest ocean would be a wrong answer. The first match wins. */
const SEAS = [
  { name: 'the Caspian Sea', south: 36, north: 47.5, west: 46, east: 55 },
  { name: 'the Sea of Azov', south: 45.2, north: 47.5, west: 34.8, east: 39.5 },
  { name: 'the Black Sea', south: 40.9, north: 47.5, west: 27.5, east: 42 },
  { name: 'the Red Sea', south: 12.6, north: 30, west: 32, east: 43.4 },
  { name: 'the Persian Gulf', south: 23.8, north: 30.6, west: 47.5, east: 56.4 },
];

/** Longitudes that separate the Atlantic from the Pacific, following the Americas from north to south. */
const AMERICAS: [latitude: number, longitude: number][] = [
  [90, -100],
  [18, -98],
  [16, -93],
  [14, -87],
  [10, -84],
  [9, -80],
  [8, -77.5],
  [0, -75],
  [-50, -71],
  [-56, -67],
  [-90, -67],
];

function americasAt(latitude: number) {
  const next = Math.max(1, AMERICAS.findIndex(([edge]) => edge <= latitude));
  const [north, northLongitude] = AMERICAS[next - 1];
  const [south, southLongitude] = AMERICAS[next];
  return northLongitude + ((north - latitude) / (north - south)) * (southLongitude - northLongitude);
}

/** Good enough for a point already known to be at sea. */
export function oceanAt(latitude: number, longitude: number) {
  const sea = SEAS.find(
    ({ south, north, west, east }) => latitude > south && latitude < north && longitude > west && longitude < east,
  );
  if (sea) return sea.name;
  const biscay = latitude > 43 && longitude < 0;
  if (latitude > 30 && latitude < 46 && longitude > -5.5 && longitude < 36.5 && !biscay) return 'the Mediterranean Sea';
  if (latitude < -60) return 'the Southern Ocean';
  if (longitude > americasAt(latitude) && longitude < 20) return 'the Atlantic Ocean';
  const australasia = latitude >= 0 ? 100 : latitude > -8 ? 106 : latitude > -20 ? 129 : 147;
  if (longitude >= 20 && longitude < australasia) return 'the Indian Ocean';
  return 'the Pacific Ocean';
}

/** For example "India", "the United States" or "the Pacific Ocean". Undefined if the service has no answer. */
export async function placeAt(latitude: number, longitude: number) {
  const response = await fetch(`${PLACES}${latitude.toFixed(3)},${longitude.toFixed(3)}`, {
    signal: AbortSignal.timeout(3000),
  });
  if (!response.ok) return undefined;
  const { country_code: code, timezone_id: zone } = await response.json();
  if (/^[A-Z]{2}$/.test(code)) return `${NAMES_WITH_THE.has(code) ? 'the ' : ''}${countryNames.of(code)}`;
  // The open sea has no country, only a general time zone.
  return String(zone).startsWith('Etc/') ? oceanAt(latitude, longitude) : undefined;
}
