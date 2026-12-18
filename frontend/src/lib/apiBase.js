// Address of the backend API.
// Public website: the API is served from the same address under /api, so the base is empty.
// Development: the local backend, unless VITE_API_URL says otherwise.
export const API_BASE = import.meta.env.PROD
  ? (import.meta.env.VITE_API_URL || '')
  : (import.meta.env.VITE_API_URL || 'http://localhost:4000');
