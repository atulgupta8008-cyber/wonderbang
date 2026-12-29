import { useMemo, useState } from 'react';
import { hasMatch, sharedBirthday } from '../lib/physics.js';
import { Reads, Slider } from './ui.jsx';

const DATE = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' });
const name = (d) => DATE.format(new Date(Date.UTC(2025, 0, d + 1)));
const more = (list, k) => [...list, ...Array.from({ length: k }, () => Math.floor(Math.random() * 365))];
export default function BirthdayLab() {
  const [people, setPeople] = useState([]);
  const [size, setSize] = useState(23);
  const [rooms, setRooms] = useState(null);
  const count = useMemo(() => people.reduce((m, d) => m.set(d, (m.get(d) || 0) + 1), new Map()), [people]);
  const matches = [...count].filter(([, c]) => c > 1);
  const fill = () => { let p = []; while (new Set(p).size === p.length) p = more(p, 1); setPeople(p); };
  const test = () => { let hit = 0; for (let i = 0; i < 1000; i++) hit += hasMatch(size); setRooms({ size, hit }); };
  return (
    <>
      <div style={{ padding: 20, display: 'grid', gap: 16 }}>
        <p className="big" style={{ fontSize: 'clamp(1.2rem, 2.6vw, 2rem)' }} aria-live="polite">{matches.length ? `Match! ${name(matches[0][0])}, after ${people.length} people.` : people.length ? `${people.length} ${people.length === 1 ? 'person' : 'people'}, no match yet.` : 'An empty room, and a year of 365 squares.'}</p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(clamp(11px, 2.2vw, 22px), 1fr))', gap: 3 }} role="img" aria-label={`Calendar with ${count.size} birthdays marked`}>
          {Array.from({ length: 365 }, (_, d) => { const c = count.get(d) || 0; return <i key={d} title={name(d)} style={{ aspectRatio: 1, borderRadius: 4, background: c > 1 ? '#e8175d' : c ? 'var(--blue)' : 'var(--soft)', transform: c > 1 ? 'scale(1.5)' : 'none', transition: 'transform .5s var(--out), background .2s' }} />; })}
        </div>
      </div>
      <div className="controls">
        <button className="btn" onClick={() => setPeople((p) => more(p, 1))}>Add a person</button>
        <button className="btn quiet" onClick={fill}>New room: fill until two match</button>
        <button className="btn quiet" onClick={() => setPeople([])} disabled={!people.length}>Empty the room</button>
      </div>
      <div className="controls">
        <Slider label="Or try 1,000 rooms of" value={size} min={2} max={80} onChange={setSize} show={`${size} people`} />
        <button className="btn" onClick={test}>Run 1,000 rooms</button>
      </div>
      <Reads items={[['Chance of a match', `${(sharedBirthday(size) * 100).toFixed(1)}%`], ['Pairs in the room', (size * (size - 1)) / 2], ['Your rooms', rooms ? `${rooms.hit} of 1,000 (${rooms.size} people)` : 'Not run yet']]} />
    </>
  );
}
