import { useEffect, useRef, useState } from 'react';

const TEXT = {
  in: ['Welcome back', 'Sign in'], up: ['Create your account', 'Create account'],
  forgot: ['Reset your password', 'Send me a link'], new: ['Choose a new password', 'Save password'],
};
function explain(e) {
  const code = e.code || '';
  if (code === 'invalid_credentials') return 'That email and password don’t match. Try again, or reset your password.';
  if (code === 'email_not_confirmed') return 'Please confirm your email first. The link is in your inbox.';
  if (code === 'user_already_exists') return 'There’s already an account with this email. Sign in instead.';
  if (code.startsWith('over_')) return 'Too many attempts right now. Please wait a few minutes and try again.';
  return e.message || 'Something went wrong. Please try again.';
}
export default function SignIn({ mode, setMode, connect }) {
  const box = useRef();
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { box.current.showModal(); }, []);
  useEffect(() => { setMsg(null); }, [mode]);
  const submit = async (e) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget));
    const email = f.email?.trim().toLowerCase();
    setBusy(true); setMsg(null);
    try {
      const { auth } = await connect();
      const back = window.location.origin + window.location.pathname + window.location.search;
      if (mode === 'in') {
        const { error } = await auth.signInWithPassword({ email, password: f.password });
        if (error) throw error;
        setMode(null);
      } else if (mode === 'up') {
        const { data, error } = await auth.signUp({ email, password: f.password, options: { data: { display_name: f.name.trim() }, emailRedirectTo: back } });
        if (error) throw error;
        if (data.session) setMode(null);
        // Supabase hides existing accounts by returning a user with no identities.
        else if (data.user?.identities?.length === 0) setMsg([true, 'There’s already an account with this email. Sign in instead.']);
        else setMsg([false, `Almost there. Open the link we sent to ${email}, and you’re in.`]);
      } else if (mode === 'forgot') {
        const { error } = await auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/record` });
        if (error) throw error;
        setMsg([false, `If ${email} has an account, a reset link is on its way.`]);
      } else {
        const { error } = await auth.updateUser({ password: f.password });
        if (error) throw error;
        setMode(null);
      }
    } catch (err) { setMsg([true, explain(err)]); } finally { setBusy(false); }
  };
  return (
    <dialog ref={box} className="signin" onClose={() => setMode(null)} aria-labelledby="signin-title">
      <form onSubmit={submit}>
        <h2 id="signin-title">{TEXT[mode][0]}</h2>
        {mode === 'up' && <label className="field">First name<input name="name" required maxLength={40} autoComplete="given-name" /></label>}
        {mode !== 'new' && <label className="field">Email<input name="email" type="email" required autoComplete="email" /></label>}
        {mode !== 'forgot' && <label className="field">Password<input name="password" type="password" required minLength={mode === 'in' ? 1 : 8} autoComplete={mode === 'in' ? 'current-password' : 'new-password'} />{mode !== 'in' && <small>At least 8 characters</small>}</label>}
        {msg && <p className={`msg ${msg[0] ? 'bad' : ''}`} role="alert">{msg[1]}</p>}
        <div className="row"><button className="btn dark" disabled={busy}>{busy ? 'One moment…' : TEXT[mode][1]}</button><button type="button" className="btn plain" onClick={() => box.current.close()}>Close</button></div>
        {mode === 'in' && <div className="row" style={{ gap: 20 }}><button type="button" className="link" onClick={() => setMode('up')}>Create an account</button><button type="button" className="link" onClick={() => setMode('forgot')}>Forgot password?</button></div>}
        {(mode === 'up' || mode === 'forgot') && <button type="button" className="link" style={{ justifySelf: 'start' }} onClick={() => setMode('in')}>I have an account</button>}
      </form>
    </dialog>
  );
}
