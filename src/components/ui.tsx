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
          <p className="text-xs font-extrabold tracking-widest text-teal-700 uppercase">Mis Pasos</p>
          <h1 className="text-2xl font-black text-slate-900 sm:text-3xl">{title}</h1>
        </div>
        {profile?.role === 'parent' && <Link to="/planes" className="btn-soft">Planes</Link>}
        <button className="btn-soft" onClick={() => void signOut()}>Cerrar sesión</button>
      </header>
      {children}
    </div>
  );
}

const kidSvg = (bg: string, hair: string, shirt: string, glasses = false) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><circle cx="60" cy="60" r="60" fill="${bg}"/><path d="M24 118 C24 88 96 88 96 118 Z" fill="${shirt}"/><circle cx="60" cy="58" r="28" fill="#FDBA74"/><path d="M32 52 C32 26 88 26 88 52 C82 38 38 38 32 52 Z" fill="${hair}"/><ellipse cx="48" cy="56" rx="4.5" ry="3.2" fill="#1E293B"/><ellipse cx="72" cy="56" rx="4.5" ry="3.2" fill="#1E293B"/>${
      glasses
        ? '<circle cx="48" cy="56" r="9" fill="none" stroke="#0F766E" stroke-width="2.5"/><circle cx="72" cy="56" r="9" fill="none" stroke="#0F766E" stroke-width="2.5"/><line x1="57" y1="56" x2="63" y2="56" stroke="#0F766E" stroke-width="2.5"/>'
        : ''
    }<path d="M49 69 Q60 78 71 69" fill="none" stroke="#9A3412" stroke-width="3.2" stroke-linecap="round"/></svg>`,
  )}`;

export const AVATARS: Record<string, { label: string; bg: string; accent: string; svg: string }> = {
  sol: { label: 'Nena con anteojos', bg: 'from-amber-200 to-orange-300', accent: 'border-t-amber-500', svg: kidSvg('#FEF3C7', '#78350F', '#F97316', true) },
  gato: { label: 'Nene sonrisa', bg: 'from-teal-200 to-emerald-300', accent: 'border-t-teal-500', svg: kidSvg('#CCFBF1', '#451A03', '#0D9488', false) },
  perro: { label: 'Nene con anteojos', bg: 'from-sky-200 to-indigo-300', accent: 'border-t-sky-500', svg: kidSvg('#E0F2FE', '#1E293B', '#2563EB', true) },
  rana: { label: 'Nena alegre', bg: 'from-rose-200 to-pink-300', accent: 'border-t-rose-500', svg: kidSvg('#FCE7F3', '#7C2D12', '#E11D48', false) },
};

export function getStudentAgeLabel(id: string, band: 'child' | 'teen'): string {
  const saved = localStorage.getItem(`mis-pasos:age:${id}`);
  if (saved) return `${saved} años`;
  return band === 'child' ? 'Infantil' : 'Adolescente';
}

export function Avatar({ name, band, style, photo }: { name: string; band: 'child' | 'teen'; style: string; photo?: string }) {
  const a = AVATARS[style] ?? AVATARS.sol!;
  if (photo) return <img src={photo} alt="" className="size-20 rounded-full object-cover ring-4 ring-white shadow-sm" />;
  if (band === 'teen') {
    return (
      <span aria-hidden className="grid size-20 shrink-0 place-items-center rounded-full bg-gradient-to-br from-indigo-700 to-cyan-600 text-4xl font-black text-white shadow-sm">
        {name.trim().charAt(0).toUpperCase()}
      </span>
    );
  }
  return <img src={a.svg} alt="" className="size-20 shrink-0 rounded-full object-cover ring-4 ring-white shadow-sm" />;
}
