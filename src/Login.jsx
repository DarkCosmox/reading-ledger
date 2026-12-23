import { useState } from 'react';
import { signIn } from './drive.js';
export const USER_KEY = 'reading-ledger-user';

export default function Login({ onLogin }) {
  const [msg, setMsg] = useState('');
  const login = async () => {
    setMsg('Opening Google…');
    try {
      const token = await signIn('openid email profile');
      const r = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', { headers: { Authorization: 'Bearer ' + token } });
      if (!r.ok) throw new Error('Could not read your Google profile.');
      const { email } = await r.json();
      localStorage.setItem(USER_KEY, email);
      onLogin(email);
    } catch (e) { setMsg(e.message); }
  };
  return <main><div className="lock">
    <img src="./logo.svg" alt="" width="96" />
    <h1>Reading ledger</h1><p>Your books, progress and notes in one place.</p>
    <button className="main" onClick={login}>Sign in with Google</button>
    <p role="status">{msg}</p>
  </div></main>;
}
