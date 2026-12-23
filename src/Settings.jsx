import { useState } from 'react';
import { today } from './store.js';
import { driveSync } from './drive.js';
import Install from './Install.jsx';
import { PIN_KEY, hashPin } from './Lock.jsx';
const ACCENTS = ['#3b5bb5', '#0f6b62', '#8a3f8f', '#a8481f', '#b3364f'];

function ListEditor({ label, items, onChange }) {
  const [text, setText] = useState('');
  return <section><h2>{label}</h2>
    <div className="chips wrap">{items.map(x => <button key={x} aria-label={`Remove ${x}`} onClick={() => items.length > 1 && onChange(items.filter(i => i !== x))}>{x} ×</button>)}</div>
    <form className="row" onSubmit={e => { e.preventDefault(); const v = text.trim(); if (v && !items.includes(v)) onChange([...items, v]); setText(''); }}>
      <input className="grow" value={text} onChange={e => setText(e.target.value)} placeholder="Add your own" aria-label={`New item for ${label}`} /><button>Add</button>
    </form></section>;
}

export default function Settings({ user, signOut, data, set, combine, restore }) {
  const [msg, say] = useState('');
  const [pin, setPin] = useState('');
  const download = (name, text) => {
    const url = URL.createObjectURL(new Blob([text]));
    Object.assign(document.createElement('a'), { href: url, download: name }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const csv = () => {
    const cols = ['title', 'author', 'series', 'type', 'status', 'at', 'total', 'unit', 'rating', 'tags', 'notes', 'finished'];
    const cell = v => '"' + String(v ?? '').replace(/^[=+\-@]/, "'$&").replaceAll('"', '""') + '"';
    download('reading.csv', [cols.join(','), ...Object.values(data.books).filter(b => !b.deleted).map(b => cols.map(c => cell(b[c])).join(','))].join('\n'));
  };
  return <>
    <p role="status">{msg}</p>
    <section><h2>Account</h2><p>{user}</p><button onClick={signOut}>Sign out</button></section>
    <Install />
    <section><h2>Google Drive backup</h2>
      <button className="main" onClick={() => { say('Connecting…'); driveSync(combine).then(() => say('Backed up and synced at ' + new Date().toLocaleTimeString()), e => say(e.message)); }}>Sign in and sync</button></section>
    <section><h2>Appearance</h2>
      <label>Theme<select value={data.theme} onChange={e => set({ theme: e.target.value })}><option value="system">Match device</option><option value="light">Light</option><option value="dark">Dark</option><option value="sepia">Sepia</option></select></label>
      <div className="row">{ACCENTS.map(c => <button key={c} className="swatch" style={{ background: c }} aria-label={`Accent ${c}`} aria-pressed={data.accent === c} onClick={() => set({ accent: c })} />)}</div>
      <label>Yearly goal<input type="number" min="0" value={data.goal} onChange={e => set({ goal: +e.target.value })} /></label></section>
    <ListEditor label="Categories" items={data.types} onChange={types => set({ types })} />
    <ListEditor label="Progress units" items={data.units} onChange={units => set({ units })} />
    <section><h2>App lock</h2>
      <input type="password" inputMode="numeric" placeholder="New PIN, 4 or more digits" aria-label="New PIN" value={pin} onChange={e => setPin(e.target.value)} />
      <button onClick={async () => { if (!/^\d{4,}$/.test(pin)) return say('Use at least 4 digits.'); localStorage.setItem(PIN_KEY, await hashPin(pin)); setPin(''); say('PIN set. It applies next time you open the app.'); }}>Set PIN</button>
      <button onClick={() => { localStorage.removeItem(PIN_KEY); say('PIN removed.'); }}>Remove PIN</button></section>
    <section className="files"><h2>Files</h2>
      <h3>Backup</h3><p>A full copy you can restore later.</p>
      <button className="main" onClick={() => download(`reading-backup-${today()}.json`, JSON.stringify(data))}>Download backup</button>
      <h3>Export</h3><p>A spreadsheet list of your books.</p>
      <button onClick={csv}>Export CSV</button>
      <h3>Restore</h3><p>Choose a .json backup to merge it in.</p>
      <input type="file" accept=".json" aria-label="Restore a backup" onChange={async e => { try { restore(JSON.parse(await e.target.files[0].text())); say('Restored.'); } catch { say('That file is not a valid backup.'); } }} />
    </section>
  </>;
}
