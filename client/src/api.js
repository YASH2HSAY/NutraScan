const API = import.meta.env.VITE_API_URL || 'http://localhost:5000';

// One place for every API call: adds JSON headers and the login token
export async function api(path, { method = 'GET', body, token } = {}) {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    // A token was sent and rejected: it has expired, so clear it and ask for a fresh login
    if (res.status === 401 && token) {
      localStorage.removeItem('token');
      localStorage.removeItem('email');
      window.location.assign('/login');
    }
    const err = new Error(data.error || 'Something went wrong');
    err.status = res.status;
    throw err;
  }
  return data;
}