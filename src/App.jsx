import { useEffect, useState } from 'react';
import { useLibrary, combineData, today } from './store.js';
import { driveSync, returned } from './drive.js';
import Login, { USER_KEY } from './Login.jsx';
import Settings from './Settings.jsx';
import Lock, { PIN_KEY } from './Lock.jsx';

const STATUS = ['Reading', 'Want to read', 'Paused', 'Finished', 'Dropped'];
const blank = { title: '', author: '', series: '', type: 'Book', status: 'Reading', unit: 'pages', at: '', total: '', rating: '', tags: '', notes: '' };
const hue = s => [...s].reduce((n, c) => n + c.charCodeAt(0) * 7, 0) % 360;

function Editor({ types, units, book, onSave, onDelete, onClose }) {
  const [f, setF] = useState(book);
  const [sure, setSure] = useState(false);
  const bind = k => ({ value: f[k] ?? '', onChange: e => setF({ ...f, [k]: e.target.value }) });
  const field = (k, label, props) => <label>{label}<input {...bind(k)} {...props} /></label>;
  const pick = (k, label, list) => <label>{label}<select {...bind(k)}>{list.map(x => <option key={x}>{x}</option>)}</select></label>;
  const num = { type: 'number', min: 0, inputMode: 'numeric' };
  return <form className="sheet" onSubmit={e => {
    e.preventDefault();
    onSave({ ...f, id: f.id || 'b' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), at: +f.at || 0, total: +f.total || 0, rating: Math.min(5, +f.rating || 0) });
  }}>
    <h2>{f.id ? 'Edit book' : 'Add a book'}</h2>
    {field('title', 'Title', { required: true })}{field('author', 'Author')}{field('series', 'Series')}
    <div className="row">{pick('type', 'Category', [...new Set([f.type, ...types])])}{pick('status', 'Status', STATUS)}</div>
    <div className="row">{pick('unit', 'Count in', [...new Set([f.unit, ...units])])}{field('at', 'I’m at', num)}{field('total', 'Total', num)}</div>
    {field('rating', 'Rating (1 to 5)', { ...num, max: 5 })}{field('tags', 'Tags, separated by commas')}
    <label>Notes<textarea rows="4" {...bind('notes')} /></label>
    <div className="row"><button className="main">Save book</button><button type="button" onClick={onClose}>Cancel</button>
      {f.id && <button type="button" onClick={() => sure ? onDelete(f.id) : setSure(true)}>{sure ? 'Confirm delete' : 'Delete'}</button>}</div>
  </form>;
}

export default function App() {
  const { data, setData, save, remove, books } = useLibrary();
  const [tab, setTab] = useState(returned ? 'Settings' : 'Library');
  const [editing, setEditing] = useState(null);
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState('Reading');
  const year = today().slice(0, 4);
  const done = books.filter(b => b.finished?.startsWith(year)).length;
  const shown = books.filter(b => (q || filter === 'All' || b.status === filter) &&
    [b.title, b.author, b.series, b.tags, b.notes, b.type].join(' ').toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => b.updated - a.updated);
  const step = b => {
    const at = b.total ? Math.min(b.at + 1, b.total) : b.at + 1;
    save({ ...b, at, status: b.total && at === b.total ? 'Finished' : 'Reading' });
  };
  const [locked, setLocked] = useState(() => !!localStorage.getItem(PIN_KEY));
  const set = change => setData(d => ({ ...d, ...change, settingsAt: Date.now() }));
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = data.theme;
    root.style.setProperty('--acc', data.accent);
  }, [data.theme, data.accent]);
  const [user, setUser] = useState(() => localStorage.getItem(USER_KEY));
  const signOut = () => { localStorage.removeItem(USER_KEY); setUser(null); };
  const [note, setNote] = useState(returned ? 'Syncing…' : '');
  const combine = remote => { const merged = combineData(data, remote); setData(d => combineData(d, remote)); return merged; };
  useEffect(() => {
    if (!returned) return;
    if (!returned.token) return setNote('Google did not allow the sync: ' + returned.error);
    driveSync(returned.token, combine).then(
      () => setNote('Backed up and synced at ' + new Date().toLocaleTimeString()),
      e => setNote('Sync failed: ' + e.message));
  }, []);
  if (!user) return <Login onLogin={setUser} />;
  if (locked) return <Lock onOpen={() => setLocked(false)} />;

  if (editing) return <main><Editor types={data.types} units={data.units} book={editing} onClose={() => setEditing(null)}
    onSave={b => { save(b); setEditing(null); }} onDelete={id => { remove(id); setEditing(null); }} /></main>;

  return <main>
    <header><h1><img src="./logo.svg" alt="" width="34" />Reading ledger</h1><p>{done} of {data.goal} books finished in {year}</p><progress max={data.goal || 1} value={done} /></header>
    {tab === 'Library' && <>
      <input placeholder="Search your library" value={q} onChange={e => setQ(e.target.value)} />
      <div className="chips">{['All', ...STATUS].map(s => <button key={s} className={s === filter ? 'main' : ''} onClick={() => setFilter(s)}>{s}</button>)}</div>
      {!shown.length && <p className="mute">Nothing here yet. Tap the + button to add a book, or choose All.</p>}
      {shown.map(b => <article key={b.id}>
        <div className="cover" style={{ background: `hsl(${hue(b.title)} 40% 32%)` }} onClick={() => setEditing(b)}>{b.title[0]}</div>
        <div className="info" onClick={() => setEditing(b)}>
          <h3>{b.title}</h3><small>{[b.author, b.type, b.rating ? '★'.repeat(b.rating) : ''].filter(Boolean).join(', ')}</small>
          {b.total > 0 && <progress max={b.total} value={b.at} />}
          <small>{b.at}{b.total ? ` of ${b.total}` : ''} {b.unit}</small>
        </div>
        <button aria-label={`Add one to ${b.title}`} onClick={() => step(b)}>+1</button>
      </article>)}
      <button className="fab main" aria-label="Add a book" onClick={() => setEditing({ ...blank, type: data.types[0], unit: data.units[0] })}>+</button>
    </>}
    {tab === 'Stats' && <>
      {STATUS.map(s => <p key={s} className="stat"><span>{s}</span><b>{books.filter(b => b.status === s).length}</b></p>)}
      <h2>By type</h2>{[...new Set(books.map(b => b.type))].map(t => <p key={t} className="stat"><span>{t}</span><b>{books.filter(b => b.type === t).length}</b></p>)}
    </>}
    {tab === 'Settings' && <Settings user={user} signOut={signOut} data={data} set={set} restore={o => setData(d => combineData(d, o))}
      note={note} />}
    <nav>{['Library', 'Stats', 'Settings'].map(t => <button key={t} aria-current={t === tab} onClick={() => setTab(t)}>{t}</button>)}</nav>
  </main>;
}
