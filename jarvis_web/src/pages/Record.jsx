import { useEffect, useState } from 'react';
import { useAuth } from '../auth/auth.jsx';
import { CHARGES } from '../data/charges.js';
import { dayNumber } from '../data/cases.js';
import { resetRecord, sentence, setName, streak, useRecord } from '../lib/record.js';
import { Link } from '../lib/router.jsx';
import { useShare } from '../lib/share.js';
import Icon from '../ui/icons.jsx';

export default function Record() {
  const r = useRecord();
  const auth = useAuth();
  const [share, shared] = useShare();
  const [sure, setSure] = useState(false);
  const [msg, setMsg] = useState('');
  const [day, setDay] = useState(0);
  useEffect(() => setDay(dayNumber()), []);
  const count = Object.keys(r.seen).length, cases = Object.values(r.cases), solved = cases.filter((c) => c[2]).length, run = streak(r.cases, day);
  const list = [...CHARGES].sort((a, b) => (r.seen[b.id] !== undefined) - (r.seen[a.id] !== undefined));
  return (
    <div className="page f-yellow">
      <div className="record">
        <section className="poster">
          <p className="wanted">Wanted</p>
          <div className="mug"><img src="/photos/duck.webp" alt="A police photo of the town’s giant rubber duck" width="600" height="600" /></div>
          <label className="alias"><span className="sr">Your name on the poster</span><input value={r.name} onChange={(e) => setName(e.target.value)} placeholder="Your name here" maxLength={20} autoComplete="given-name" /></label>
          <p className="for">for</p>
          <h1>{sentence(r.seen)}</h1>
          <p className="reward">Reward: one duck</p>
        </section>
        <div className="file">
          <p className="tally"><strong>{count}</strong> of {CHARGES.length} offences</p>
          <p>Every strange thing you catch happening in the town goes on this list, with the reason it happened.</p>
          <dl className="stats"><div><dt>Cases solved</dt><dd>{solved}</dd></div><div><dt>Days in a row</dt><dd>{run}</dd></div></dl>
          <div className="row"><Link to="/town" className="btn dark">{count ? 'Break something else' : 'Break something'}<Icon name="go" /></Link>{count > 0 && <button className="btn plain" onClick={() => share(`I’m wanted for ${count} ${count === 1 ? 'offence' : 'offences'} against physics.`, window.location.origin)}><Icon name="share" />Confess to a friend</button>}</div>
          <p role="status">{shared}</p>
        </div>
      </div>
      <h2 className="mid">The charge sheet</h2>
      <ol className="charges">
        {list.map((c) => (r.seen[c.id] !== undefined
          ? <li key={c.id} className="guilty"><strong>{c.name}</strong><p>{c.why}</p></li>
          : <li key={c.id}><strong><i aria-hidden="true" style={{ width: `${c.name.length * 0.52}em` }} /><span className="sr">Not found yet</span></strong><p>{c.hint}</p></li>))}
      </ol>
      <section className="keep">
        <h2 className="mid">Keep your record</h2>
        {auth.available && !auth.user && <><p>It’s saved in this browser. Make a free account to carry it to your other devices.</p><div className="row"><button className="btn dark" onClick={() => auth.openSignIn('up')}>Create an account</button><button className="btn plain" onClick={() => auth.openSignIn('in')}>Sign in</button></div></>}
        {auth.user && <><p>Signed in as {auth.user.email}. Your record follows you to any device.</p><div className="row"><button className="btn plain" onClick={auth.signOut}>Sign out</button></div></>}
        {!auth.available && <p>It’s saved in this browser, on this device only.</p>}
        <div className="row">
          {sure ? <><p>This can’t be undone.</p><button className="btn dark" onClick={async () => { setSure(false); if (auth.user) setMsg(await auth.deleteData()); else { resetRecord(); setMsg('Your record is wiped. As far as we know, you’re innocent.'); } }}>Yes, wipe it</button><button className="btn plain" onClick={() => setSure(false)}>Keep it</button></> : <button className="link" onClick={() => setSure(true)}>{auth.user ? 'Delete my data' : 'Wipe my record'}</button>}
        </div>
        <p role="status">{msg}</p>
      </section>
    </div>
  );
}
