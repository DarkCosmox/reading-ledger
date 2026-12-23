import { useEffect, useState } from 'react';
let saved;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); saved = e; window.dispatchEvent(new Event('can-install')); });

export default function Install() {
  const [prompt, setPrompt] = useState(saved);
  useEffect(() => {
    const ready = () => setPrompt(saved);
    window.addEventListener('can-install', ready);
    return () => window.removeEventListener('can-install', ready);
  }, []);
  return <section><h2>Install app</h2>
    {prompt ? <button className="main" onClick={() => { prompt.prompt(); saved = null; setPrompt(null); }}>Install now</button>
      : <p>iPhone: open this site in Safari, tap Share, then Add to Home Screen. Android or PC: open the browser menu and choose Install app or Add to Home screen. It may already be installed.</p>}
  </section>;
}
