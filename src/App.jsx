import { useState } from 'react';
import { useLibrary, merge, today } from './store.js';
import Sync from './Sync.jsx';

const TYPES = ['Book', 'Technical', 'Web novel', 'Light novel', 'Self development'];
const STATUS = ['Reading', 'Want to read', 'Paused', 'Finished', 'Dropped'];
const blank = { title: '', author: '', series: '', type: 'Book', status: 'Reading', unit: 'pages', at: '', total: '', rating: '', tags: '', notes: '' };
const hue = s => [...s].reduce((n, c) => n + c.charCodeAt(0) * 7, 0) % 360;

function Editor({ book, onSave, onDelete, onClose }) {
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
    <div className="row">{pick('type', 'Type', TYPES)}{pick('status', 'Status', STATUS)}</div>
    <div className="row">{pick('unit', 'Count in', ['pages', 'chapters', 'volumes'])}{field('at', 'I’m at', num)}{field('total', 'Total', num)}</div>
    {field('rating', 'Rating (1 to 5)', { ...num, max: 5 })}{field('tags', 'Tags, separated by commas')}
    <label>Notes<textarea rows="4" {...bind('notes')} /></label>
    <div className="row"><button className="main">Save book</button><button type="button" onClick={onClose}>Cancel</button>
      {f.id && <button type="button" onClick={() => sure ? onDelete(f.id) : setSure(true)}>{sure ? 'Confirm delete' : 'Delete'}</button>}</div>
  </form>;
}

export default function App() {
  const { data, setData, save, remove, books } = useLibrary();
  const [tab, setTab] = useState('Library');
  const [editing, setEditing] = useState(null);
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState('Reading');
  const [msg, say] = useState('');
  const year = today().slice(0, 4);
  const done = books.filter(b => b.finished?.startsWith(year)).length;
  const shown = books.filter(b => (q || filter === 'All' || b.status === filter) &&
    [b.title, b.author, b.series, b.tags, b.notes, b.type].join(' ').toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => b.updated - a.updated);
  const step = b => {
    const at = b.total ? Math.min(b.at + 1, b.total) : b.at + 1;
    save({ ...b, at, status: b.total && at === b.total ? 'Finished' : 'Reading' });
  };
  const backup = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: 'application/json' }));
    Object.assign(document.createElement('a'), { href: url, download: `reading-backup-${today()}.json` }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const restore = async e => {
    try {
      const s = JSON.parse(await e.target.files[0].text());
      const list = Array.isArray(s) ? s : Object.values(s.books);
      setData(d => ({ ...d, books: merge(d.books, list) })); say('Backup restored.');
    } catch { say('That file is not a valid backup.'); }
  };

  if (editing) return <main><Editor book={editing} onClose={() => setEditing(null)}
    onSave={b => { save(b); setEditing(null); }} onDelete={id => { remove(id); setEditing(null); }} /></main>;

  return <main>
    <header><h1>Reading ledger</h1><p>{done} of {data.goal} books finished in {year}</p><progress max={data.goal || 1} value={done} /></header>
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
      <button className="fab main" aria-label="Add a book" onClick={() => setEditing(blank)}>+</button>
    </>}
    {tab === 'Stats' && <>
      <label>Yearly goal<input type="number" min="0" value={data.goal} onChange={e => setData({ ...data, goal: +e.target.value })} /></label>
      {STATUS.map(s => <p key={s} className="stat"><span>{s}</span><b>{books.filter(b => b.status === s).length}</b></p>)}
      <h2>By type</h2>{TYPES.map(t => <p key={t} className="stat"><span>{t}</span><b>{books.filter(b => b.type === t).length}</b></p>)}
    </>}
    {tab === 'Backup' && <>
      <h2>Backup file</h2><button className="main" onClick={backup}>Download backup</button>
      <label>Restore a backup<input type="file" accept=".json" onChange={restore} /></label>
      <h2>Sync</h2><Sync data={data} setData={setData} say={say} /><p role="status">{msg}</p>
    </>}
    <nav>{['Library', 'Stats', 'Backup'].map(t => <button key={t} aria-current={t === tab} onClick={() => setTab(t)}>{t}</button>)}</nav>
  </main>;
}
