const API_URL = import.meta.env.VITE_API_URL;

// Throws Error with a user-facing message; `status` set for HTTP errors.
export async function apiGet(path, params = {}, signal) {
  const url = new URL(path, API_URL);
  for (const [k, v] of Object.entries(params)) {
    if (v !== '' && v !== undefined && v !== null) url.searchParams.set(k, v);
  }
  const res = await fetch(url, { signal });
  if (!res.ok) {
    const err = new Error(res.status === 404 ? 'Not found' : `Request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return res.json();
}
