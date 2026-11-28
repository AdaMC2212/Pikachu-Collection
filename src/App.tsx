import { useCallback, useEffect, useState } from 'react';
import { pikachus } from './content';
import { Scene } from './scene/Scene';
import type { View } from './scene/CameraRig';
import { StoryPanel } from './ui/StoryPanel';

// The view lives in the URL hash so every Pikachu has a shareable link: #/mount-fuji, #/map.
function readHash(): View {
  const key = decodeURIComponent(location.hash.replace(/^#\/?/, ''));
  if (key === 'map') return { kind: 'map' };
  return pikachus.some((p) => p.slug === key) ? { kind: 'pikachu', slug: key } : { kind: 'cabinet' };
}

export default function App() {
  const [view, setView] = useState<View>(readHash);
  useEffect(() => {
    const onHash = () => setView(readHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const go = useCallback((key: string) => {
    location.hash = key ? `/${key}` : '/';
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && go('');
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go]);

  const index = view.kind === 'pikachu' ? pikachus.findIndex((p) => p.slug === view.slug) : -1;
  const step = (n: number) => go(pikachus[(index + n + pikachus.length) % pikachus.length].slug);
  const pinned = pikachus.filter((p) => p.lat !== undefined && p.lng !== undefined);

  return (
    <div className="app">
      <Scene pikachus={pikachus} view={view} onSelect={go} />
      <header className={view.kind === 'pikachu' ? 'tucked' : ''}>
        <h1>
          Pikachu Collection <small>{pikachus.length}</small>
        </h1>
        <nav>
          <button className={view.kind !== 'map' ? 'on' : ''} onClick={() => go('')}>Cabinet</button>
          <button className={view.kind === 'map' ? 'on' : ''} onClick={() => go('map')}>Map</button>
        </nav>
      </header>
      {index >= 0 && (
        <StoryPanel pikachu={pikachus[index]} onClose={() => go('')} onPrev={() => step(-1)} onNext={() => step(1)} />
      )}
      {view.kind === 'cabinet' && <p className="tip">Tap a Pikachu to take it off the shelf</p>}
      {view.kind === 'map' && (
        <div className="origins">
          {pinned.length ? (
            pinned.map((p) => (
              <button key={p.slug} onClick={() => go(p.slug)}>
                <b>{p.name}</b>
                {p.placeAcquired}
              </button>
            ))
          ) : (
            <p className="muted">No origins yet. Pins appear once a Pikachu has a place.</p>
          )}
        </div>
      )}
    </div>
  );
}
