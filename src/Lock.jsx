import { useState } from 'react';
export const PIN_KEY = 'reading-ledger-pin';
export async function hashPin(pin) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('ledger:' + pin));
  return [...new Uint8Array(bytes)].map(b => b.toString(16).padStart(2, '0')).join('');
}
export default function Lock({ onOpen }) {
  const [pin, setPin] = useState('');
  const [wrong, setWrong] = useState(false);
  return <main><form className="lock" onSubmit={async e => {
    e.preventDefault();
    if (await hashPin(pin) === localStorage.getItem(PIN_KEY)) onOpen(); else { setWrong(true); setPin(''); }
  }}>
    <img src="./logo.svg" alt="" width="90" /><h1>Reading ledger</h1>
    <input type="password" inputMode="numeric" placeholder="PIN" aria-label="PIN" value={pin} onChange={e => setPin(e.target.value)} />
    <button className="main">Unlock</button>{wrong && <p role="alert">Wrong PIN.</p>}
  </form></main>;
}
