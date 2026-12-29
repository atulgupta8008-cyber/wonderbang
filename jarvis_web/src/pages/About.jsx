import { useState } from 'react';
import { AI, AUTHOR } from '../brand.js';
import { Link } from '../lib/router.jsx';

const KEY = import.meta.env.VITE_WEB3FORMS_ACCESS_KEY;
function Feedback() {
  const [state, setState] = useState('');
  if (!KEY) return <p>Found a mistake, or thought of a law we should add? <a href={`${AUTHOR.url}`} rel="noreferrer">Tell {AUTHOR.name} on GitHub</a>.</p>;
  const send = async (e) => {
    e.preventDefault();
    const form = e.currentTarget, data = Object.fromEntries(new FormData(form));
    if (data.botcheck) return;
    setState('sending');
    try {
      const r = await fetch('https://api.web3forms.com/submit', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ access_key: KEY, subject: 'Wonderbang feedback', message: data.message, ...(data.email ? { email: data.email } : {}) }) });
      if (!r.ok) throw new Error();
      form.reset(); setState('sent');
    } catch { setState('failed'); }
  };
  return (
    <form className="feedback" onSubmit={send}>
      <label className="field">Your message<textarea name="message" required minLength={5} maxLength={2000} rows={4} /></label>
      <label className="field">Email, if you’d like a reply<input name="email" type="email" autoComplete="email" /></label>
      <input name="botcheck" tabIndex={-1} autoComplete="off" className="sr" aria-hidden="true" />
      <button className="btn dark" disabled={state === 'sending'}>{state === 'sending' ? 'Sending…' : 'Send'}</button>
      <p role="status">{state === 'sent' ? 'Sent. Thank you.' : state === 'failed' ? 'That didn’t send. Please try again in a moment.' : ''}</p>
    </form>
  );
}
export default function About() {
  return (
    <div className="page f-pink about">
      <h1 className="big">You learn how a thing works by breaking it.</h1>
      <div className="prose">
        <p className="lede">Toddlers know this. They drop the spoon, watch it fall, and drop it again. Then school starts, and the spoon becomes a formula. Wonderbang gives you the spoon back.</p>
        <h2>What happens on a planet?</h2>
        <p>You’re whatever you drew. Long legs run fast, big heads hit hard. Eat anything smaller than you and you grow, until the only thing left is the planet. No two planets pull, slip or bounce the same way, and tomorrow’s are different again. There’s nothing to lose and nothing to keep up with, so leave whenever you like.</p>
        <h2>How does my drawing learn to walk?</h2>
        <p>By failing a lot. Your drawing becomes a soft body with a few muscles in it, and at first they twitch at random. The website keeps whichever tries travelled furthest, mixes them, changes them slightly and goes again, hundreds of times. There’s no walking animation anywhere in the site. Nobody, including us, knows how your creature will move until it does.</p>
        <p>We do help it balance a little, the way your inner ear helps you. Break a law of physics and its old walk may stop working, so it has to invent another. All of this happens on your own device, without any AI service.</p>
        <h2>Is the physics real?</h2>
        <p>Nothing here is a recorded animation, in the town or on the planets. Every brick, car and cow is moved by a physics engine that works out forces 60 times a second. Change a law and it recalculates everything from there, so even we don’t know exactly what will happen.</p>
        <p>We do bend a few things so you can see them. Eight minutes of leftover sunlight takes about five seconds here, a lake freezes in moments, and “Pull” is real gravity turned up trillions of times. The newspaper tells you the true version.</p>
        <h2>Where’s the AI?</h2>
        {AI ? <p>There are two kinds. One is the learning above, which starts from nothing each time. The other is a large AI model, and you’ll only meet it in the “Type anything” box. Name something the town has never seen and the AI works out how to build it from simple shapes. When you type your own “what if”, an AI works out which laws your question would change, sets them, and writes that evening’s front page. It never chats, marks or teaches you. The town does that part. AI can get facts wrong, so stories it wrote say so at the bottom. The back issues and daily cases were written ahead of time, and need no AI to run.</p> : <p>In your creature. Learning to walk by trial and error is real machine learning, and it starts from nothing every time. It runs on your own device. No outside AI service is involved, and nothing here chats, marks or teaches you. The newspaper stories and daily cases were written ahead of time.</p>}
        <h2>What do you store?</h2>
        <p>Creatures you draw, and the list of what you’ve eaten, stay in your browser. When you send one to a friend, the drawing and everything it learned travel inside the link itself, so we never see it. Your record stays in your browser too. If you make an account, a copy is kept with it so you can use other devices. {AI ? 'Questions, and names of things the town doesn’t know, are sent to Google’s Gemini or to Groq to be answered, without your name or account, so don’t put anything private in them.' : 'What you type in the town stays on your device.'} There are no ads and no tracking.</p>
        <h2>Say something</h2>
        <Feedback />
        <p>Made by <a href={AUTHOR.url} rel="noreferrer">{AUTHOR.name}</a>. <Link to="/play">Back to the planets</Link></p>
      </div>
    </div>
  );
}
