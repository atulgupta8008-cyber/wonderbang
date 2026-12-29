import { useCallback, useEffect, useState } from 'react';
import { API_URL } from '../config.js';

const KEY = 'admin.key'; // kept for this browser tab only; the server decides whether it is valid
const when = (d) => (d ? new Date(d).toLocaleString() : '–');
export default function Admin() {
  const [key, setKey] = useState('');
  useEffect(() => { setKey(sessionStorage.getItem(KEY) || ''); }, []);
  const [trail, setTrail] = useState([{ path: '/users', field: 'users', title: 'People' }]);
  const [rows, setRows] = useState(null);
  const [error, setError] = useState('');
  const here = trail[trail.length - 1];
  const load = useCallback(async () => {
    if (!key) return;
    setRows(null); setError('');
    try {
      const r = await fetch(`${API_URL}/api/admin${here.path}`, { headers: { 'X-Admin-Key': key } });
      if (r.status === 403) { sessionStorage.removeItem(KEY); setKey(''); setError('That key was not accepted.'); return; }
      if (!r.ok) throw new Error();
      sessionStorage.setItem(KEY, key);
      setRows((await r.json())[here.field]);
    } catch { setError('The server did not answer. It may be waking up, so try again in a minute.'); }
  }, [key, here]);
  useEffect(() => { load(); }, [load]);
  if (!key) return <div className="wrap"><form className="stack" style={{ maxWidth: 420 }} onSubmit={(e) => { e.preventDefault(); setKey(new FormData(e.currentTarget).get('key').trim()); }}><h1>Admin</h1><label className="field">Admin key<input name="key" type="password" required autoComplete="off" /></label><button className="btn">Open</button>{error && <p className="msg bad" role="alert">{error}</p>}</form></div>;
  const go = (step) => setTrail([...trail, step]);
  return (
    <div className="wrap stack" style={{ justifyItems: 'stretch' }}>
      <h1>{here.title}</h1>
      <div className="row">{trail.length > 1 && <button className="btn quiet small" onClick={() => setTrail(trail.slice(0, -1))}>Back</button>}<button className="btn quiet small" onClick={load}>Refresh</button><button className="btn quiet small" onClick={() => { sessionStorage.removeItem(KEY); setKey(''); }}>Lock</button></div>
      {error && <p className="msg bad" role="alert">{error}</p>}
      {!rows && !error && <p>Loading…</p>}
      {rows?.length === 0 && <p>Nothing here yet.</p>}
      {rows?.length > 0 && (
        <div className="scroll-x"><table className="table">
          {here.field === 'users' && <><thead><tr><th>Name</th><th>Email</th><th>Conversations</th><th>Joined</th></tr></thead><tbody>{rows.map((u) => <tr key={u.id}><td><button className="link" onClick={() => go({ path: `/users/${encodeURIComponent(u.id)}/sessions`, field: 'sessions', title: u.display_name || u.email })}>{u.display_name || 'No name'}</button></td><td>{u.email}</td><td>{u.session_count}</td><td>{when(u.created_at)}</td></tr>)}</tbody></>}
          {here.field === 'sessions' && <><thead><tr><th>Conversation</th><th>Tool</th><th>Messages</th><th>Last used</th></tr></thead><tbody>{rows.map((s) => <tr key={s.id}><td><button className="link" onClick={() => go({ path: `/sessions/${encodeURIComponent(s.id)}/messages`, field: 'messages', title: s.session_title || 'Untitled' })}>{s.session_title || 'Untitled'}</button></td><td>{{ professor: 'Ask', architect: 'Teach' }[s.mode] || s.mode}</td><td>{s.message_count}</td><td>{when(s.updated_at)}</td></tr>)}</tbody></>}
          {here.field === 'messages' && <tbody>{rows.map((m, i) => <tr key={m.id || i}><td style={{ verticalAlign: 'top', whiteSpace: 'nowrap' }}><strong>{m.role === 'user' ? 'Person' : 'AI'}</strong><br />{when(m.created_at)}</td><td style={{ whiteSpace: 'pre-wrap' }}>{m.content}</td></tr>)}</tbody>}
        </table></div>
      )}
    </div>
  );
}
