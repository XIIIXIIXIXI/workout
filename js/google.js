// Signing in with Google by sending the whole page to Google and back.
// A pop-up does not work reliably in an iPhone Home Screen app, and Firebase's own redirect needs
// the app to be hosted by Firebase. Google sends the browser back to the app's address with
// "#id_token=..." at the end, and cloud.js hands that token to Firebase.
// No screen and no Firebase code here, so tests/sync.test.mjs can run it in Node.

export function signInUrl(clientId, backTo, state, nonce) {
  const p = new URLSearchParams({ client_id: clientId, redirect_uri: backTo, response_type: 'id_token', scope: 'openid email profile', state, nonce, prompt: 'select_account' });
  return 'https://accounts.google.com/o/oauth2/v2/auth?' + p;
}

// What the token says about the person (the middle part of a JWT)
export function claims(token) {
  const part = String(token).split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
  return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(part), (c) => c.charCodeAt(0))));
}

// Read the address Google sent the browser back to. expected = { state, nonce } from when the sign-in was started.
// Returns null when the address is not a return from Google, else { idToken } or { error } (an empty error: the person cancelled).
export function readReturn(hash, expected) {
  const p = new URLSearchParams(String(hash || '').replace(/^#/, ''));
  if (!p.has('id_token') && !p.has('error')) return null;
  if (!expected || !expected.state || p.get('state') !== expected.state) return { error: 'This sign-in was not started on this phone. Please try again.' };
  if (p.has('error')) return { error: p.get('error') === 'access_denied' ? '' : 'Google did not sign you in (' + p.get('error') + ').' };
  try {
    if (claims(p.get('id_token')).nonce !== expected.nonce) return { error: 'The answer from Google did not match this sign-in. Please try again.' };
  } catch (err) {
    return { error: 'The answer from Google could not be read. Please try again.' };
  }
  return { idToken: p.get('id_token') };
}
