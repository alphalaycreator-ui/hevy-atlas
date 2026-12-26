// Server-only Hevy OAuth helpers. client_secret comes from env, never shipped to browser.
export const CLIENT_ID = process.env.HEVY_CLIENT_ID || '92f540287d5cbdf4042b9ca3f919d2ed';
export const AUTHORIZE_URL = process.env.HEVY_AUTHORIZE_URL || 'https://hevy.com/oauth/authorize';
export const TOKEN_URL = process.env.HEVY_TOKEN_URL || 'https://hevy.com/api/token';
export const API_BASE = process.env.HEVY_API_BASE || 'https://api.hevyapp.com/v1';

export function redirectUri(req) {
  if (process.env.HEVY_REDIRECT_URI) return process.env.HEVY_REDIRECT_URI;
  return new URL('/oauth/callback', req.url).toString();
}

export function authorizeUrl(req, state) {
  const u = new URL(AUTHORIZE_URL);
  u.searchParams.set('client_id', CLIENT_ID);
  u.searchParams.set('redirect_uri', redirectUri(req));
  u.searchParams.set('state', state);
  return u.toString();
}

// Official docs: POST form-encoded grant_type/code/client_id/client_secret.
// No PKCE, no redirect_uri in the token exchange.
export async function exchangeToken(params) {
  const secret = process.env.HEVY_CLIENT_SECRET;
  if (!secret) throw new Error('HEVY_CLIENT_SECRET env var is not set');
  const body = new URLSearchParams({ ...params, client_id: CLIENT_ID, client_secret: secret });
  const r = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  });
  if (!r.ok) throw new Error('Hevy token endpoint returned ' + r.status);
  return r.json(); // {access_token, token_type, expires_in, refresh_token, user_id, username, profile_pic}
}

export const cookieOpts = { httpOnly: true, secure: (process.env.HEVY_REDIRECT_URI || '').startsWith('https://'), sameSite: 'lax', path: '/' };
