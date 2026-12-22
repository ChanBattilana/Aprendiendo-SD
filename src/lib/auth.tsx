import type { Session } from '@supabase/supabase-js';
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Profile } from './database.types';
import { errorText, supabase } from './supabase';

type Auth = {
  loading: boolean; session: Session | null; profile: Profile | null; error: string | null; recovering: boolean;
  refresh: () => Promise<void>; signOut: () => Promise<void>;
};
const Ctx = createContext<Auth | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [recovering, setRecovering] = useState(false);
  const uid = session?.user.id;

  useEffect(() => {
    // No llamar a Supabase dentro del callback (puede bloquear el cliente).
    const { data } = supabase.auth.onAuthStateChange((event, s) => {
      setSession(s);
      setReady(true);
      if (event === 'PASSWORD_RECOVERY') setRecovering(true);
      if (event === 'SIGNED_OUT') setRecovering(false);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const refresh = useCallback(async () => {
    if (!uid) return;
    const { data, error: e } = await supabase.from('profiles').select('*').eq('id', uid).maybeSingle();
    setProfile(data);
    setError(e ? errorText(e) : data ? null : 'No se encontró tu perfil. ¿Corriste schema.sql antes de registrarte?');
  }, [uid]);

  useEffect(() => { setProfile(null); setError(null); void refresh(); }, [refresh]);

  const signOut = async () => { await supabase.auth.signOut(); };
  const loading = !ready || (!!uid && profile?.id !== uid && !error);
  return <Ctx.Provider value={{ loading, session, profile, error, recovering, refresh, signOut }}>{children}</Ctx.Provider>;
}

export function useAuth(): Auth {
  const c = useContext(Ctx);
  if (!c) throw new Error('Falta AuthProvider');
  return c;
}
