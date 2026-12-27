// Validate the API origin: http/https only, trailing slash removed, no credentials in the URL.
export function apiBase(raw) {
  let u;
  try { u = new URL(String(raw).trim()); } catch { throw new Error(`API_BASE_URL is not a valid URL: ${raw}`); }
  if (!['http:', 'https:'].includes(u.protocol)) throw new Error(`API_BASE_URL must use http or https, not ${u.protocol}`);
  if (u.username || u.password) throw new Error('API_BASE_URL must not contain credentials');
  return (u.origin + u.pathname).replace(/\/+$/, '');
}
