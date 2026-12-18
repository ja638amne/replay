import { auth } from './firebase';
import { API_BASE as BASE } from './apiBase';


async function getAuthHeader() {
  const user = auth.currentUser;
  if (!user) return {};
  const token = await user.getIdToken();
  return { Authorization: `Bearer ${token}` };
}

async function request(method, path, body) {
  const headers = {
    'Content-Type': 'application/json',
    ...(await getAuthHeader()),
  };

  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    ...(body ? { body: JSON.stringify(body) } : {}),
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    const err    = new Error(data.error || 'Request failed');
    err.status   = res.status;
    err.data     = data;
    throw err;
  }

  return data;
}

export const api = {
  get:    (path)       => request('GET',    path),
  post:   (path, body) => request('POST',   path, body),
  patch:  (path, body) => request('PATCH',  path, body),
  delete: (path)       => request('DELETE', path),
};
