import { createContext, lazy, Suspense, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { getRecord, merge, pack, resetRecord, setName, subscribe } from '../lib/record.js';

const Ctx = createContext(null);
const available = Boolean(import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY);
export const useAuth = () => useContext(Ctx);
const SignIn = lazy(() => import('./SignIn.jsx'));
// The account library is only downloaded when someone has, or wants, an account.
export const db = async () => {
  const { supabase } = await import('../supabaseClient.js');
  if (!supabase) throw new Error('Accounts are not set up on this site yet.');
  return supabase;
};

const mayHaveSession = () => /access_token=|error_code=/.test(window.location.hash) || Object.keys(localStorage).some((k) => /^sb-.*-auth-token$/.test(k));

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);
  const [dialog, setDialog] = useState(null); // 'in' | 'up' | 'forgot' | 'new'
  const stop = useRef(null);
  const syncFor = useRef(null);
  const saveNow = useRef(async () => {});

  // Joins this browser's record with the account's, then keeps the account up to date.
  const startSync = useCallback((supabase, u) => {
    if (syncFor.current === u.id) return;
    syncFor.current = u.id;
    const meta = u.user_metadata || {};
    merge(meta.record);
    if (!getRecord().name && meta.display_name) setName(meta.display_name.split(' ')[0]);
    let last = JSON.stringify(meta.record || null);
    let timer;
    const save = async () => {
      clearTimeout(timer);
      const p = pack(getRecord());
      if (JSON.stringify(p) === last) return;
      const { error } = await supabase.auth.updateUser({ data: { record: p } });
      if (!error) last = JSON.stringify(p);
    };
    saveNow.current = save;
    const later = () => { clearTimeout(timer); timer = setTimeout(save, 2500); };
    later();
    const off = subscribe(later);
    stop.current = () => { off(); clearTimeout(timer); syncFor.current = null; saveNow.current = async () => {}; };
  }, []);

  const connect = useCallback(async () => {
    const supabase = await db();
    if (connect.on) return supabase;
    connect.on = true;
    supabase.auth.onAuthStateChange((event, session) => {
      setUser(session?.user ?? null);
      setReady(true);
      if (event === 'PASSWORD_RECOVERY') setDialog('new');
      if (session?.user) setTimeout(() => startSync(supabase, session.user), 0);
      else stop.current?.();
    });
    return supabase;
  }, [startSync]);

  useEffect(() => {
    // Older versions of the site kept passwords and profiles in the browser. Remove them.
    Object.keys(localStorage).filter((k) => k.startsWith('jarvis_')).forEach((k) => localStorage.removeItem(k));
    if (available && mayHaveSession()) connect().catch(() => setReady(true)); else setReady(true);
  }, [connect]);

  const value = useMemo(() => ({
    user, ready, connect, available,
    openSignIn: (mode = 'in') => setDialog(mode),
    signOut: async () => {
      await saveNow.current();
      stop.current?.();
      await (await db()).auth.signOut();
      resetRecord(); // it is safe in the account; the next person here starts fresh
    },
    deleteData: async () => {
      const supabase = await db();
      stop.current?.();
      const { error } = await supabase.auth.updateUser({ data: { record: null, progress: null, display_name: null } });
      if (error) return 'Your data could not be deleted. Please try again.';
      await supabase.auth.signOut();
      resetRecord();
      return 'Your data is deleted and you are signed out. To remove the login itself, send us a note from the About page.';
    },
  }), [user, ready, connect]);
  return <Ctx.Provider value={value}>{children}{dialog && <Suspense fallback={null}><SignIn mode={dialog} setMode={setDialog} connect={connect} /></Suspense>}</Ctx.Provider>;
}
