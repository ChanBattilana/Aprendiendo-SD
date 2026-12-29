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
    <div className="min-h-screen bg-[#f7f3e9]">
      <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
        <header className="no-print mb-6 flex flex-wrap items-center gap-3 rounded-3xl border border-stone-200/80 bg-white/90 px-5 py-4 shadow-sm backdrop-blur">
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
    </div>
  );
}

export type AvatarHairStyle = 'short' | 'curly' | 'bob' | 'long' | 'bun' | 'fade';
export type AvatarAccessory = 'none' | 'glasses' | 'cap' | 'headband' | 'headphones';
export type AvatarExpression = 'smile' | 'wink' | 'calm';

export interface AvatarConfig {
  skinTone: string;
  hairColor: string;
  hairStyle: AvatarHairStyle;
  eyeColor: string;
  accessory: AvatarAccessory;
  outfitColor: string;
  expression: AvatarExpression;
  bgColor: string;
}

export const DEFAULT_AVATAR_CONFIG: AvatarConfig = {
  skinTone: '#F1C6A4',
  hairColor: '#4A3122',
  hairStyle: 'short',
  eyeColor: '#4A3728',
  accessory: 'none',
  outfitColor: '#0D9488',
  expression: 'smile',
  bgColor: '#FEF3C7',
};

const AVATAR_PRESETS: Record<string, AvatarConfig> = {
  sol: {
    skinTone: '#F1C6A4',
    hairColor: '#5C3A21',
    hairStyle: 'bob',
    eyeColor: '#4A3728',
    accessory: 'glasses',
    outfitColor: '#EA580C',
    expression: 'smile',
    bgColor: '#FEF3C7',
  },
  gato: {
    skinTone: '#E8B896',
    hairColor: '#3B2820',
    hairStyle: 'short',
    eyeColor: '#3E2B1E',
    accessory: 'none',
    outfitColor: '#0D9488',
    expression: 'smile',
    bgColor: '#CCFBF1',
  },
  perro: {
    skinTone: '#D49A74',
    hairColor: '#241812',
    hairStyle: 'curly',
    eyeColor: '#3E2B1E',
    accessory: 'glasses',
    outfitColor: '#2563EB',
    expression: 'smile',
    bgColor: '#E0F2FE',
  },
  rana: {
    skinTone: '#F5D0B5',
    hairColor: '#6E472B',
    hairStyle: 'long',
    eyeColor: '#4A3728',
    accessory: 'headband',
    outfitColor: '#E11D48',
    expression: 'smile',
    bgColor: '#FCE7F3',
  },
};

export function loadAvatarConfig(studentId: string | undefined, style: string): AvatarConfig {
  if (studentId) {
    try {
      const raw = localStorage.getItem(`mis-pasos:avatar-config:${studentId}`);
      if (raw) return { ...DEFAULT_AVATAR_CONFIG, ...(JSON.parse(raw) as Partial<AvatarConfig>) };
    } catch {
      // ignore invalid JSON
    }
  }
  return AVATAR_PRESETS[style] ?? DEFAULT_AVATAR_CONFIG;
}

export function saveAvatarConfig(studentId: string, cfg: AvatarConfig): void {
  localStorage.setItem(`mis-pasos:avatar-config:${studentId}`, JSON.stringify(cfg));
}

export function buildBitmojiSvg(cfg: AvatarConfig): string {
  const hairBack =
    cfg.hairStyle === 'long'
      ? `<path d="M22 48 C18 22, 82 22, 78 48 L84 94 L16 94 Z" fill="${cfg.hairColor}"/>`
      : cfg.hairStyle === 'bob'
        ? `<path d="M24 46 C22 22, 78 22, 76 46 L80 72 L20 72 Z" fill="${cfg.hairColor}"/>`
        : '';

  const hairBun = cfg.hairStyle === 'bun' ? `<circle cx="50" cy="18" r="11" fill="${cfg.hairColor}"/>` : '';

  const hairTop =
    cfg.hairStyle === 'short'
      ? `<path d="M26 43 C27 19, 73 19, 74 43 C66 31, 34 31, 26 43 Z" fill="${cfg.hairColor}"/>`
      : cfg.hairStyle === 'fade'
        ? `<path d="M28 40 C32 22, 68 22, 72 40 C64 31, 36 31, 28 40 Z" fill="${cfg.hairColor}"/>`
        : cfg.hairStyle === 'curly'
          ? `<g fill="${cfg.hairColor}"><circle cx="31" cy="31" r="9"/><circle cx="42" cy="24" r="10"/><circle cx="57" cy="24" r="10"/><circle cx="68" cy="31" r="9"/><circle cx="26" cy="40" r="7"/><circle cx="74" cy="40" r="7"/></g>`
          : `<path d="M25 43 C28 20, 72 20, 75 43 C64 30, 36 30, 25 43 Z" fill="${cfg.hairColor}"/>`;

  const rightEye =
    cfg.expression === 'wink'
      ? `<path d="M55 48 Q59.5 44 64 48" stroke="#2D1E17" stroke-width="2.6" stroke-linecap="round" fill="none"/>`
      : `<g><ellipse cx="59.5" cy="48" rx="4.8" ry="3.6" fill="#FFFFFF" transform="rotate(8 59.5 48)"/><circle cx="59" cy="48" r="2.5" fill="${cfg.eyeColor}"/><circle cx="59.9" cy="47" r="0.9" fill="#FFFFFF"/></g>`;

  const mouth =
    cfg.expression === 'calm'
      ? `<path d="M43 61 Q50 64.5 57 61" stroke="#9A4E44" stroke-width="2.6" stroke-linecap="round" fill="none"/>`
      : `<path d="M40 59.5 Q50 69 60 59.5" stroke="#9A4E44" stroke-width="2.8" stroke-linecap="round" fill="none"/><path d="M43 61 Q50 65.5 57 61" fill="#FFFFFF" opacity="0.85"/>`;

  const accessory =
    cfg.accessory === 'glasses'
      ? `<g stroke="#1E293B" stroke-width="2.4" fill="rgba(255,255,255,0.18)"><rect x="33" y="42.5" width="14" height="10.5" rx="4.5"/><rect x="53" y="42.5" width="14" height="10.5" rx="4.5"/><line x1="47" y1="47.5" x2="53" y2="47.5"/></g>`
      : cfg.accessory === 'cap'
        ? `<g><path d="M24 37 C26 17, 74 17, 76 37 Z" fill="#0F766E"/><path d="M22 37 L82 37 C84 37, 83 41, 76 41 L25 41 Z" fill="#115E59"/></g>`
        : cfg.accessory === 'headband'
          ? `<path d="M26 36 Q50 27 74 36" stroke="#F59E0B" stroke-width="5.5" stroke-linecap="round" fill="none"/>`
          : cfg.accessory === 'headphones'
            ? `<g><path d="M23 47 C23 16, 77 16, 77 47" stroke="#334155" stroke-width="5" fill="none"/><rect x="17" y="44" width="10" height="18" rx="5" fill="#0F172A"/><rect x="73" y="44" width="10" height="18" rx="5" fill="#0F172A"/></g>`
            : '';

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
    <rect width="100" height="100" rx="50" fill="${cfg.bgColor}"/>
    ${hairBack}
    ${hairBun}
    <path d="M16 102 C16 74, 84 74, 84 102 Z" fill="${cfg.outfitColor}"/>
    <rect x="42.5" y="68" width="15" height="14" rx="7" fill="${cfg.skinTone}"/>
    <circle cx="25" cy="52" r="6.2" fill="${cfg.skinTone}"/>
    <circle cx="75" cy="52" r="6.2" fill="${cfg.skinTone}"/>
    <ellipse cx="50" cy="49.5" rx="23.5" ry="25.5" fill="${cfg.skinTone}"/>
    <ellipse cx="35.5" cy="56.5" rx="4.8" ry="2.6" fill="#E98B7D" opacity="0.34"/>
    <ellipse cx="64.5" cy="56.5" rx="4.8" ry="2.6" fill="#E98B7D" opacity="0.34"/>
    ${hairTop}
    <g>
      <ellipse cx="40.5" cy="48" rx="4.8" ry="3.6" fill="#FFFFFF" transform="rotate(-8 40.5 48)"/>
      <circle cx="41" cy="48" r="2.5" fill="${cfg.eyeColor}"/>
      <circle cx="41.9" cy="47" r="0.9" fill="#FFFFFF"/>
      ${rightEye}
    </g>
    <path d="M35 41.5 Q40.5 39 46 41.5" stroke="${cfg.hairColor}" stroke-width="2.2" stroke-linecap="round" fill="none"/>
    <path d="M54 41.5 Q59.5 39 65 41.5" stroke="${cfg.hairColor}" stroke-width="2.2" stroke-linecap="round" fill="none"/>
    <path d="M50 49 Q48 53.5 50 55.2" stroke="#B98263" stroke-width="1.8" stroke-linecap="round" fill="none"/>
    ${mouth}
    ${accessory}
  </svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export const AVATARS: Record<string, { label: string; bg: string; accent: string; svg: string }> = {
  sol: { label: 'Nena con anteojos', bg: 'from-amber-200 to-orange-300', accent: 'border-t-amber-500', svg: buildBitmojiSvg(AVATAR_PRESETS.sol!) },
  gato: { label: 'Nene sonrisa', bg: 'from-teal-200 to-emerald-300', accent: 'border-t-teal-500', svg: buildBitmojiSvg(AVATAR_PRESETS.gato!) },
  perro: { label: 'Nene rulos', bg: 'from-sky-200 to-indigo-300', accent: 'border-t-sky-500', svg: buildBitmojiSvg(AVATAR_PRESETS.perro!) },
  rana: { label: 'Nena alegre', bg: 'from-rose-200 to-pink-300', accent: 'border-t-rose-500', svg: buildBitmojiSvg(AVATAR_PRESETS.rana!) },
};

export function getStudentAgeLabel(id: string, band: 'child' | 'teen'): string {
  const saved = localStorage.getItem(`mis-pasos:age:${id}`);
  if (saved) return `${saved} años`;
  return band === 'child' ? 'Infantil' : 'Adolescente';
}

export function Avatar({
  name,
  style,
  photo,
  studentId,
  config,
}: {
  name: string;
  band: 'child' | 'teen';
  style: string;
  photo?: string;
  studentId?: string;
  config?: AvatarConfig;
}) {
  if (photo) return <img src={photo} alt={name} className="size-20 rounded-full object-cover ring-4 ring-white shadow-md" />;
  const resolved = config ?? loadAvatarConfig(studentId, style);
  return <img src={buildBitmojiSvg(resolved)} alt={name} className="size-20 shrink-0 rounded-full object-cover ring-4 ring-white shadow-md" />;
}
