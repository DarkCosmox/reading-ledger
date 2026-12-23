import { useState } from 'react';
import { createClient } from '@supabase/supabase-js';
import { CONFIG } from './config.js';
import { merge } from './store.js';
const db = CONFIG.url ? createClient(CONFIG.url, CONFIG.key) : null;

export default function Sync({ data, setData, say }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  if (!db) return <p className="mute">Cloud sync is off. See the README to turn it on.</p>;

  async function auth(method) {
    const { error } = await db.auth[method]({ email, password });
    say(error ? error.message : method === 'signUp' ? 'Check your email to confirm, then sign in.' : 'Signed in.');
  }
  async function sync() {
    const { data: { session } } = await db.auth.getSession();
    if (!session) return say('Sign in first.');
    let remote = [];
    for (let from = 0; ; from += 500) {
      const { data: rows, error } = await db.from('books').select('data').order('id').range(from, from + 499);
      if (error) return say(error.message);
      remote = remote.concat(rows.map(r => r.data));
      if (rows.length < 500) break;
    }
    const books = merge(data.books, remote);
    setData(d => ({ ...d, books: merge(d.books, remote) }));
    const rows = Object.values(books).map(b => ({ user_id: session.user.id, id: b.id, data: b }));
    const { error } = rows.length ? await db.from('books').upsert(rows) : {};
    say(error ? error.message : 'Synced.');
  }
  return <>
    <input type="email" placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} />
    <input type="password" placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} />
    <div className="row"><button onClick={() => auth('signInWithPassword')}>Sign in</button>
      <button onClick={() => auth('signUp')}>Create account</button>
      <button className="main" onClick={sync}>Sync now</button></div>
  </>;
}
