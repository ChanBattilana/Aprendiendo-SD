import { useState, type FormEvent, type ReactNode } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ErrorBox } from '../components/ui';
import { useAuth } from '../lib/auth';
import type { Role } from '../lib/database.types';
import { errorText, redirect, supabase } from '../lib/supabase';

type Mode = 'login' | 'register' | 'reset';

const Shell = ({ title, children }: { title: string; children: ReactNode }) => (
  <main className="mx-auto max-w-md p-5">
    <p className="mb-1 text-4xl font-black text-indigo-700">MIS PASOS</p>
    <h1 className="mb-4 text-xl font-bold">{title}</h1>
    <div className="card space-y-3">{children}</div>
  </main>
);

export function AuthPage({ mode }: { mode: Mode }) {
  const { session } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState<Role>('parent');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [info, setInfo] = useState<string>();
  if (session) return <Navigate to="/" replace />;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true); setError(undefined); setInfo(undefined);
    try {
      if (mode === 'login') {
        const { error: err } = await supabase.auth.signInWithPassword({ email, password });
        if (err) throw err;
      } else if (mode === 'register') {
        const { data, error: err } = await supabase.auth.signUp({ email, password, options: { data: { full_name: name, role }, emailRedirectTo: redirect('/') } });
        if (err) throw err;
        if (!data.session) setInfo('Si el email es nuevo, te enviamos un enlace para confirmar la cuenta.');
      } else {
        const { error: err } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: redirect('/nueva-clave') });
        if (err) throw err;
        setInfo('Si el email existe, vas a recibir un enlace. Abrilo en este mismo navegador.');
      }
    } catch (err) { setError(errorText(err as Error)); }
    finally { setBusy(false); }
  };

  const oauth = async (provider: 'google' | 'azure') => {
    const { error: err } = await supabase.auth.signInWithOAuth({ provider, options: { redirectTo: redirect('/'), scopes: provider === 'azure' ? 'email' : undefined } });
    if (err) setError(errorText(err));
  };

  return (
    <Shell title={mode === 'login' ? 'Ingresar' : mode === 'register' ? 'Crear cuenta' : 'Recuperar contraseña'}>
      <form onSubmit={(e) => void submit(e)} className="space-y-3">
        {mode === 'register' && (
          <>
            <label className="block">Nombre<input className="input" required value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" /></label>
            <label className="block">Soy
              <select className="input" value={role} onChange={(e) => setRole(e.target.value as Role)}>
                <option value="parent">Madre, padre o tutor</option>
                <option value="therapist">Psicopedagoga/o</option>
              </select>
            </label>
          </>
        )}
        <label className="block">Email<input className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" /></label>
        {mode !== 'reset' && (
          <label className="block">Contraseña<input className="input" type="password" required minLength={mode === 'register' ? 8 : undefined} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} /></label>
        )}
        <ErrorBox text={error} />
        {info && <p role="status" className="rounded-xl bg-emerald-50 p-3 text-emerald-900">{info}</p>}
        <button className="btn-primary w-full" disabled={busy}>{busy ? 'Un momento…' : mode === 'login' ? 'Ingresar' : mode === 'register' ? 'Registrarme' : 'Enviar enlace'}</button>
      </form>
      {mode !== 'reset' && (
        <>
          <button className="btn-soft w-full" onClick={() => void oauth('google')}>Continuar con Google</button>
          <button className="btn-soft w-full" onClick={() => void oauth('azure')}>Continuar con Microsoft / Outlook</button>
        </>
      )}
      <nav className="flex justify-between text-sm font-semibold text-indigo-700">
        {mode === 'login' ? <><Link to="/registro">Crear cuenta</Link><Link to="/recuperar">Olvidé mi contraseña</Link></> : <Link to="/ingresar">Volver a ingresar</Link>}
      </nav>
    </Shell>
  );
}

export function NewPassword() {
  const { session, signOut } = useAuth();
  const nav = useNavigate();
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string>();
  const [ok, setOk] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const { error: err } = await supabase.auth.updateUser({ password });
    if (err) return setError(errorText(err));
    setOk(true);
  };
  return (
    <Shell title="Nueva contraseña">
      {!session ? <p>El enlace venció o no es válido. <Link className="underline" to="/recuperar">Pedí otro</Link>.</p> : ok ? (
        <>
          <p>Contraseña actualizada.</p>
          <button className="btn-primary" onClick={() => void signOut().then(() => nav('/ingresar'))}>Ingresar de nuevo</button>
        </>
      ) : (
        <form onSubmit={(e) => void submit(e)} className="space-y-3">
          <label className="block">Contraseña nueva<input className="input" type="password" minLength={8} required value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" /></label>
          <ErrorBox text={error} />
          <button className="btn-primary w-full">Guardar</button>
        </form>
      )}
    </Shell>
  );
}
