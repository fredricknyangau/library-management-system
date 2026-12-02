const API_URL = import.meta.env.VITE_API_URL;

function getAuthHeaders() {
  const token = localStorage.getItem('token');
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function parseError(res) {
  let message = res.status === 404 ? 'Not found' : `Request failed (${res.status})`;
  try {
    const body = await res.json();
    if (Array.isArray(body?.message)) {
      message = body.message.join(', ');
    } else if (typeof body?.message === 'string') {
      message = body.message;
    }
  } catch {
    // Response body is not JSON; keep fallback message.
  }
  const err = new Error(message);
  err.status = res.status;
  return err;
}

// Throws Error with a user-facing message; `status` set for HTTP errors.
export async function apiGet(path, params = {}, signal) {
  if (!API_URL) {
    throw new Error('VITE_API_URL is not configured');
  }

  const url = new URL(path, API_URL);
  for (const [k, v] of Object.entries(params)) {
    if (v !== '' && v !== undefined && v !== null) url.searchParams.set(k, v);
  }
  const res = await fetch(url, {
    headers: getAuthHeaders(),
    signal,
  });
  if (!res.ok) {
    throw await parseError(res);
  }
  return res.json();
}

export async function apiPost(path, body = {}, signal) {
  if (!API_URL) {
    throw new Error('VITE_API_URL is not configured');
  }

  const url = new URL(path, API_URL);
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeaders(),
    },
    body: JSON.stringify(body),
    signal,
  });
  if (!res.ok) {
    throw await parseError(res);
  }
  return res.json();
}

export async function apiPatch(path, body = {}, signal) {
  if (!API_URL) {
    throw new Error('VITE_API_URL is not configured');
  }

  const url = new URL(path, API_URL);
  const res = await fetch(url, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeaders(),
    },
    body: JSON.stringify(body),
    signal,
  });
  if (!res.ok) {
    throw await parseError(res);
  }
  return res.json();
}
