import { GOOGLE_CLIENT_ID } from './config.js';
const NAME = 'reading-ledger-backup.json';

export function signIn(scope = 'https://www.googleapis.com/auth/drive.file') {
  return new Promise((ok, fail) => {
    if (!GOOGLE_CLIENT_ID) return fail(new Error('Add your Google client ID in src/config.js.'));
    if (!window.google) return fail(new Error('Google did not load. Check your connection.'));
    google.accounts.oauth2.initTokenClient({
      client_id: GOOGLE_CLIENT_ID,
      scope,
      callback: r => r.access_token ? ok(r.access_token) : fail(new Error('Sign-in was not completed.')),
      error_callback: () => fail(new Error('Sign-in window was closed or blocked.')),
    }).requestAccessToken();
  });
}

// Reads the Drive copy, combines it with this device, then writes the result back
export async function driveSync(combine) {
  const token = await signIn();
  const call = async (url, options = {}) => {
    const r = await fetch('https://www.googleapis.com/' + url, { ...options, headers: { Authorization: 'Bearer ' + token, ...options.headers } });
    if (!r.ok) throw new Error('Google Drive error ' + r.status);
    return r.json();
  };
  const q = encodeURIComponent(`name='${NAME}' and trashed=false`);
  const { files } = await call(`drive/v3/files?q=${q}&orderBy=modifiedTime desc`);
  let id = files[0]?.id;
  const merged = combine(id ? await call(`drive/v3/files/${id}?alt=media`) : null);
  if (!id) id = (await call('drive/v3/files', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: NAME }) })).id;
  await call(`upload/drive/v3/files/${id}?uploadType=media`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(merged) });
}
