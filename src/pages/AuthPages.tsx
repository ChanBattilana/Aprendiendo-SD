import { useState, type FormEvent, type ReactNode } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ErrorBox } from '../components/ui';
import { useAuth } from '../lib/auth';
import type { Role } from '../lib/database.types';
import { errorText, redirect, supabase } from '../lib/supabase';

type Mode = 'login' | 'register' | 'reset';

const Shell = ({ title, children }: { title: string; children: ReactNode }) => (
  <div className="min-h-screen bg-[#fffaf3] lg:grid lg:grid-cols-2">
    {/* Panel visual: hero superior en mobile/tablet, columna izquierda en desktop */}
    <aside className="relative flex flex-col justify-between bg-gradient-to-br from-teal-700 via-teal-600 to-amber-500 p-6 text-white sm:p-10 lg:p-12">
      <div className="flex items-center justify-between">
        <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-1.5 text-xs font-extrabold tracking-widest uppercase backdrop-blur-sm">
          Mis Pasos
        </span>
        <span className="rounded-full bg-amber-300 px-3 py-1 text-xs font-black text-slate-900 uppercase">
          Casa + Consultorio
        </span>
      </div>

      <div className="my-6 lg:my-auto">
        <div className="overflow-hidden rounded-3xl border-4 border-white/80 bg-[#fffaf3] shadow-xl">
          <img
            src="/images/login-hero.jpg"
            alt="Chicos estudiando con cuadernos, lápices de colores y un pizarrón con vocales en mayúsculas"
            className="h-52 w-full object-cover sm:h-72 lg:h-80"
          />
        </div>
        <h2 className="mt-6 text-2xl font-black tracking-tight uppercase sm:text-3xl lg:text-4xl">
          Aprender paso a paso
        </h2>
        <p className="mt-2 max-w-md text-sm font-medium text-teal-50 sm:text-base">
          Actividades claras, visuales y progresivas para acompañar cada logro entre la familia y la psicopedagoga.
        </p>
      </div>

      <p className="hidden text-xs font-semibold text-teal-100/90 lg:block">
        Diseñado con alto contraste, lectura en mayúsculas y seguimiento compartido.
      </p>
    </aside>

    {/* Columna de acceso */}
    <main className="flex items-center justify-center bg-gradient-to-br from-[#fffaf3] via-[#f8f3ea] to-[#f1ebe0] p-5 sm:p-10">
      <div className="w-full max-w-md">
        <div className="space-y-5 rounded-[2rem] border border-stone-200/90 bg-white/95 p-7 shadow-xl shadow-stone-200/60 backdrop-blur sm:p-8">
          <div className="space-y-1">
            <span className="inline-block rounded-full bg-teal-50 px-3 py-1 text-[11px] font-black tracking-widest text-teal-700 uppercase">
              Acceso
            </span>
            <h1 className="text-3xl font-black tracking-tight text-slate-900">{title}</h1>
          </div>
          {children}
        </div>
      </div>
    </main>
  </div>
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
        const { data, error: err } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { full_name: name, role }, emailRedirectTo: redirect('/') },
        });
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
    const { error: err } = await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo: redirect('/'), scopes: provider === 'azure' ? 'email' : undefined },
    });
    if (err) setError(errorText(err));
  };

  return (
    <Shell title={mode === 'login' ? 'Ingresar' : mode === 'register' ? 'Crear cuenta' : 'Recuperar contraseña'}>
      <form onSubmit={(e) => void submit(e)} className="space-y-3">
        {mode === 'register' && (
          <>
            <label className="block text-sm font-bold text-slate-700">
              Nombre
              <input className="input mt-1" required value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
            </label>
            <label className="block text-sm font-bold text-slate-700">
              Soy
              <select className="input mt-1" value={role} onChange={(e) => setRole(e.target.value as Role)}>
                <option value="parent">Madre, padre o tutor</option>
                <option value="therapist">Psicopedagoga/o</option>
              </select>
            </label>
          </>
        )}
        <label className="block text-sm font-bold text-slate-700">
          Email
          <input className="input mt-1" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
        </label>
        {mode !== 'reset' && (
          <label className="block text-sm font-bold text-slate-700">
            Contraseña
            <input
              className="input mt-1"
              type="password"
              required
              minLength={mode === 'register' ? 8 : undefined}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            />
          </label>
        )}
        <ErrorBox text={error} />
        {info && <p role="status" className="rounded-xl border border-emerald-300 bg-emerald-50 p-3 text-sm font-semibold text-emerald-900">{info}</p>}
        <button
          className="w-full rounded-2xl bg-gradient-to-r from-teal-700 to-emerald-600 px-5 py-3.5 text-base font-black tracking-wide text-white shadow-md shadow-teal-700/20 transition hover:from-teal-800 hover:to-emerald-700 disabled:opacity-60"
          disabled={busy}
        >
          {busy ? 'Un momento…' : mode === 'login' ? 'INGRESAR' : mode === 'register' ? 'CREAR CUENTA' : 'ENVIAR ENLACE'}
        </button>
      </form>

      {mode !== 'reset' && (
        <div className="space-y-2.5 pt-1">
          <div className="relative flex items-center py-1">
            <div className="grow border-t border-stone-200" />
            <span className="mx-3 text-xs font-bold text-stone-400 uppercase">o</span>
            <div className="grow border-t border-stone-200" />
          </div>
          <button
            type="button"
            className="flex w-full items-center justify-center gap-3 rounded-xl border border-stone-200 bg-white px-4 py-3 text-sm font-bold text-slate-600 shadow-sm transition hover:bg-stone-50"
            onClick={() => void oauth('google')}
          >
            <svg viewBox="0 0 24 24" className="size-5 shrink-0" aria-hidden="true">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" />
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
            </svg>
            Continuar con Google
          </button>
        </div>
      )}

      <nav className="flex flex-wrap justify-between gap-2 pt-2 text-sm font-bold text-teal-700">
        {mode === 'login' ? (
          <>
            <Link className="hover:underline" to="/registro">CREAR CUENTA</Link>
            <Link className="hover:underline" to="/recuperar">OLVIDÉ MI CONTRASEÑA</Link>
          </>
        ) : (
          <Link className="hover:underline" to="/ingresar">VOLVER A INGRESAR</Link>
        )}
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
      {!session ? (
        <p className="text-sm text-slate-700">
          El enlace venció o no es válido. <Link className="font-bold text-teal-700 underline" to="/recuperar">Pedí otro</Link>.
        </p>
      ) : ok ? (
        <div className="space-y-3">
          <p className="font-semibold text-emerald-800">Contraseña actualizada.</p>
          <button className="btn-primary w-full bg-teal-700 hover:bg-teal-800" onClick={() => void signOut().then(() => nav('/ingresar'))}>
            INGRESAR DE NUEVO
          </button>
        </div>
      ) : (
        <form onSubmit={(e) => void submit(e)} className="space-y-3">
          <label className="block text-sm font-bold text-slate-700">
            Contraseña nueva
            <input className="input mt-1" type="password" minLength={8} required value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" />
          </label>
          <ErrorBox text={error} />
          <button className="btn-primary w-full bg-teal-700 hover:bg-teal-800">GUARDAR</button>
        </form>
      )}
    </Shell>
  );
}
