import { jsonResponse } from './_lib/supabase.mjs';

export async function handler(event) {
  let country = event.headers?.['x-country'] || '';
  const nfGeo = event.headers?.['x-nf-geo'];
  if (!country && nfGeo) {
    try {
      const parsed = JSON.parse(Buffer.from(nfGeo, 'base64').toString('utf8'));
      country = parsed?.country?.code || '';
    } catch {
      // ignore malformed header
    }
  }

  const acceptLang = event.headers?.['accept-language'] || '';
  const isPH = country.toUpperCase() === 'PH' || acceptLang.toLowerCase().includes('en-ph') || acceptLang.toLowerCase().includes('fil');

  return jsonResponse(200, {
    country: country || null,
    currency: isPH ? 'PHP' : 'USD',
  });
}
