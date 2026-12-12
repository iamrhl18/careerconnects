const base = (import.meta.env.VITE_API_URL || 'http://localhost:8080').replace(/\/$/, '');

export async function api(path, { auth, body, signal, method } = {}) {
  const headers = { Accept: 'application/json' };
  if (auth) headers.Authorization = auth;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const response = await fetch(base + '/api' + path, {
    method: method || (body === undefined ? 'GET' : 'POST'),
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    signal,
  });
  if (!response.ok) {
    if (response.status === 401) throw Object.assign(new Error('Please sign in again or check your credentials.'), { status: 401 });
    const detail = await response.json().catch(() => null);
    const message = response.status === 404 ? 'This listing is no longer available.' : `Request failed (HTTP ${response.status}).`;
    throw Object.assign(new Error(detail?.detail || message), { status: response.status });
  }
  return response.json();
}

export function listingsPath(path, params) {
  return path + '?' + new URLSearchParams(params);
}

export const types = { JOB: 'Job', INTERNSHIP: 'Internship' };
export const workplaces = { UNSPECIFIED: 'Unspecified', REMOTE: 'Remote', HYBRID: 'Hybrid', ONSITE: 'On-site' };
