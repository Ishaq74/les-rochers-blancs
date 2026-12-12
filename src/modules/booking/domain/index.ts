export const DEFAULT_BOOKING_URL = 'https://secure.reservit.com/fo/booking/2/476581';
export const DEFAULT_BOOKING_SECTIONS = ['hero', 'rooms'] as const;

export function parseBookingSections(raw: string | null | undefined): string[] {
  if (!raw?.trim()) return [...DEFAULT_BOOKING_SECTIONS];
  return raw.split(',').map((value) => value.trim()).filter(Boolean);
}

export function resolveBookingUrl(
  urls: Partial<Record<string, string>>,
  locale: string,
): string | null {
  const normalized = locale.split('-')[0];
  return urls[normalized] ?? urls.fr ?? null;
}
