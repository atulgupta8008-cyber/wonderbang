import { useState } from 'react';
import { API_URL } from '../config.js';
import { AUTHOR, BRAND } from '../brand.js';
import { Link } from '../lib/router.jsx';

export default function About() {
  const [state, setState] = useState('');
  const send = async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    const d = Object.fromEntries(new FormData(form));
    setState('sending');
    try {
      const r = await fetch(`${API_URL}/api/feedback`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ topic: d.topic, message: d.message, ...(d.name && { name: d.name }), ...(d.email && { email: d.email }), rating: 'Not asked' }) });
      if (!r.ok || (await r.json()).success === false) throw new Error();
      form.reset();
      setState('sent');
    } catch { setState('failed'); }
  };
  return (
    <div className="wrap blocks">
      <header className="page-head"><h1>Curiosity starts with being wrong.</h1><p className="lead">Hearing an answer is easy to forget. Being sure of something and then watching it fall apart isn’t. {BRAND} is built around that moment.</p></header>
      <div className="two">
        <section className="stack"><h2>Where we use AI</h2><div className="prose"><p>Questions, answers and experiments are fixed pages. No AI runs when you use them.</p><p>AI powers two tools: <Link to="/ask">Ask why</Link>, a tutor for your own questions, and <Link to="/teach">Teach it back</Link>, a student you explain things to. AI can make mistakes, so treat what it says as a starting point and check anything important.</p></div></section>
        <section className="stack"><h2>What we store</h2><div className="prose"><p>Your guesses, streak and first name stay in your browser. If you sign in, a copy is saved to your account so that it follows you between devices.</p><p>Conversations with the AI tools, and files you upload to them, are stored so you can return to them. You can delete all of it on <Link to="/me">your page</Link>.</p></div></section>
      </div>
      <section className="two" id="feedback">
        <div className="stack"><h2>Found a mistake? Got a question for us?</h2><p className="lead">If an answer looks wrong, tell us. We of all people should be happy to hear it.</p><p>{BRAND} is made by <a href={AUTHOR.url} rel="me noopener">{AUTHOR.name}</a>.</p></div>
        <form className="stack" onSubmit={send}>
          <label className="field">What’s it about?<select name="topic" defaultValue="Something looks wrong"><option>Something looks wrong</option><option>A question you should add</option><option>Anything else</option></select></label>
          <label className="field">Message<textarea name="message" required maxLength={4000} /></label>
          <label className="field">Name (optional)<input name="name" autoComplete="name" maxLength={80} /></label>
          <label className="field">Email, if you’d like a reply (optional)<input name="email" type="email" autoComplete="email" /></label>
          <button className="btn" disabled={state === 'sending'}>{state === 'sending' ? 'Sending…' : 'Send feedback'}</button>
          <p role="status" className="msg">{state === 'sent' ? 'Sent. Thank you.' : state === 'failed' ? 'That didn’t send. The server may be waking up, so try again in a minute.' : ''}</p>
        </form>
      </section>
    </div>
  );
}
