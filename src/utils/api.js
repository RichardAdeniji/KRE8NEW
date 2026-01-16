// Centralized API base URL for frontend -> backend requests
// Set REACT_APP_API_URL in your frontend environment (e.g., Render) to your backend's /api base
// Example: https://your-backend.onrender.com/api

let envApi = process.env.REACT_APP_API_URL;

console.log('Raw REACT_APP_API_URL:', envApi);

// Ensure envApi ends with /api to match backend mount
if (envApi && !/\/?api\/?$/.test(envApi)) {
  envApi = envApi.endsWith('/') ? `${envApi}api` : `${envApi}/api`;
}

console.log('Processed envApi:', envApi);

// Fallbacks for local development
const localFallback = 'http://localhost:5000/api';

export const API_URL = envApi && envApi.trim().length > 0 ? envApi : localFallback;

console.log('Final API_URL:', API_URL);

export function buildApiUrl(path) {
  if (!path.startsWith('/')) {
    return `${API_URL}/${path}`;
  }
  // path already has leading slash
  if (API_URL.endsWith('/')) {
    return `${API_URL.slice(0, -1)}${path}`;
  }
  return `${API_URL}${path}`;
}


