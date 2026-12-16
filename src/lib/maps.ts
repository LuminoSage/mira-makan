// Google Maps is only ever a deep link (spec F2). These use the documented
// cross-platform "Maps URLs" format, which opens the Google Maps app on a phone
// when it is installed and the website otherwise:
// https://developers.google.com/maps/documentation/urls/get-started

const SEARCH = 'https://www.google.com/maps/search/?api=1&query=';

/** Search by name (+ address) + city — the spec's fallback when there is no place id. */
export function googleMapsSearchUrl(name: string, address?: string | null): string {
  const parts = [name];
  if (address) parts.push(address);
  if (!/bandung/i.test(parts.join(' '))) parts.push('Bandung');
  return SEARCH + encodeURIComponent(parts.join(', '));
}

/** Search at exact coordinates — used for her own pins, which may not exist on Google. */
export function googleMapsPinUrl(lat: number, lng: number): string {
  return SEARCH + encodeURIComponent(`${lat.toFixed(6)},${lng.toFixed(6)}`);
}

/** Directions to the source-backed coordinates of a venue. */
export function googleMapsDirectionsUrl(lat: number, lng: number): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
    `${lat.toFixed(6)},${lng.toFixed(6)}`,
  )}`;
}

export function osmElementUrl(osmId: string): string {
  return `https://www.openstreetmap.org/${osmId}`;
}
