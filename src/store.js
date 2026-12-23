import { useEffect, useState } from 'react';
const KEY = 'reading-ledger';
export const today = () => new Date().toLocaleDateString('en-CA');

// Newest copy of each book wins
export function merge(books, list) {
  const out = { ...books };
  for (const b of list) if (b?.id && (!out[b.id] || b.updated > out[b.id].updated)) out[b.id] = b;
  return out;
}

const DEFAULTS = { books: {}, goal: 12, theme: 'system', accent: '#0f6b62', settingsAt: 0,
  types: ['Book', 'Technical', 'Web novel', 'Light novel', 'Self development', 'Manga', 'Manhwa', 'Comic', 'Fan fiction', 'Poetry', 'Biography', 'Research paper', 'Article', 'Audiobook'],
  units: ['pages', 'chapters', 'volumes', 'issues', 'minutes', '%'] };

// Combines a backup with what is here: newest book and newest settings win
export function combineData(here, other) {
  if (!other) return here;
  const list = Array.isArray(other) ? other : Object.values(other.books);
  const { books, ...settings } = other;
  const newer = !Array.isArray(other) && other.settingsAt > here.settingsAt;
  return { ...here, ...(newer ? settings : {}), books: merge(here.books, list) };
}

export function useLibrary() {
  const [data, setData] = useState(() => ({ ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || '{}') }));
  useEffect(() => localStorage.setItem(KEY, JSON.stringify(data)), [data]);
  const save = book => setData(d => {
    const old = d.books[book.id];
    const diff = (book.at || 0) - (old?.at || 0);
    const log = old && diff ? [...(old.log || []), { date: today(), n: diff, unit: book.unit }] : old?.log || [];
    const finished = book.status === 'Finished' ? old?.finished || today() : '';
    return { ...d, books: { ...d.books, [book.id]: { ...book, log, finished, updated: Date.now() } } };
  });
  const remove = id => setData(d => ({ ...d, books: { ...d.books, [id]: { id, deleted: true, updated: Date.now() } } }));
  return { data, setData, save, remove, books: Object.values(data.books).filter(b => !b.deleted) };
}
