import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../lib/auth';

export function useLoad<T>(fn: () => Promise<T>, deps: unknown[]) {
  const [data, setData] = useState<T>();
  const [error, setError] = useState<string>();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const run = useCallback(fn, deps);
  const reload = useCallback(async () => {
    try { setData(await run()); setError(undefined); }
    catch (e) { setError(e instanceof Error ? e.message : 'Error inesperado'); }
  }, [run]);
  useEffect(() => { void reload(); }, [reload]);
  return { data, error, reload };
}

export const Spinner = () => <p role="status" className="p-10 text-center font-bold">CARGANDO…</p>;
export const ErrorBox = ({ text }: { text?: string | null }) =>
  text ? <p role="alert" className="rounded-xl border-2 border-amber-400 bg-amber-50 p-3 text-amber-900">{text}</p> : null;

export function Page({ title, children, back }: { title: string; children: ReactNode; back?: string }) {
  const { profile, signOut } = useAuth();
  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
      <header className="no-print mb-6 flex flex-wrap items-center gap-3 border-b border-slate-200 pb-4">
        {back && <Link to={back} className="btn-soft">← Volver</Link>}
        <div className="mr-auto">
          <p className="text-xs font-extrabold tracking-widest text-indigo-600 uppercase">Mis Pasos</p>
          <h1 className="text-2xl font-black text-slate-900 sm:text-3xl">{title}</h1>
        </div>
        {profile?.role === 'parent' && <Link to="/planes" className="btn-soft">Planes</Link>}
        <button className="btn-soft" onClick={() => void signOut()}>Cerrar sesión</button>
      </header>
      {children}
    </div>
  );
}

export const AVATARS: Record<string, { emoji: string; bg: string }> = {
  sol: { emoji: '☀️', bg: 'from-amber-300 to-orange-400' },
  gato: { emoji: '🐱', bg: 'from-pink-300 to-rose-400' },
  perro: { emoji: '🐶', bg: 'from-sky-300 to-blue-400' },
  rana: { emoji: '🐸', bg: 'from-lime-300 to-emerald-400' },
};
export function Avatar({ name, band, style, photo }: { name: string; band: 'child' | 'teen'; style: string; photo?: string }) {
  const a = AVATARS[style] ?? AVATARS.sol!;
  if (photo) return <img src={photo} alt="" className="size-20 rounded-full object-cover ring-4 ring-white" />;
  // Adolescentes: inicial sobria, sin dibujos.
  return (
    <span aria-hidden className={`grid size-20 shrink-0 place-items-center rounded-full bg-gradient-to-br text-4xl font-black ${band === 'teen' ? 'from-indigo-700 to-cyan-600 text-white' : a.bg}`}>
      {band === 'teen' ? name.trim().charAt(0).toUpperCase() : a.emoji}
    </span>
  );
}
