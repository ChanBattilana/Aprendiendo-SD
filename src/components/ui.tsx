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
  // Cabello base completo (sin huecos de piel arriba)
  const hairBack =
    cfg.hairStyle === 'long'
      ? `<path d="M18 46 C16 14, 84 14, 82 46 L86 92 C76 96, 24 96, 14 92 Z" fill="${cfg.hairColor}"/>`
      : cfg.hairStyle === 'bob'
        ? `<path d="M20 44 C18 14, 82 14, 80 44 L83 74 C72 78, 28 78, 17 74 Z" fill="${cfg.hairColor}"/>`
        : cfg.hairStyle === 'bun'
          ? `<g fill="${cfg.hairColor}">
               <circle cx="24" cy="30" r="11"/>
               <circle cx="76" cy="30" r="11"/>
               <path d="M20 48 C18 14, 82 14, 80 48 Z"/>
             </g>`
          : `<path d="M22 46 C20 14, 80 14, 78 46 Z" fill="${cfg.hairColor}"/>`;

  // Flequillo suave y natural sobre la frente
  const hairBangs =
    cfg.hairStyle === 'curly'
      ? `<g fill="${cfg.hairColor}">
           <circle cx="28" cy="34" r="9"/>
           <circle cx="39" cy="26" r="10"/>
           <circle cx="52" cy="24" r="11"/>
           <circle cx="64" cy="28" r="10"/>
           <circle cx="73" cy="36" r="8.5"/>
         </g>`
      : cfg.hairStyle === 'fade'
        ? `<path d="M24 41 C26 19, 74 19, 76 41 C67 31, 56 30, 50 35 C42 30, 32 32, 24 41 Z" fill="${cfg.hairColor}"/>`
        : `<path d="M22 44 C22 16, 78 16, 78 44 C72 34, 62 32, 54 39 C51 32, 42 32, 37 40 C32 33, 25 35, 22 44 Z" fill="${cfg.hairColor}"/>`;

  const rightEye =
    cfg.expression === 'wink'
      ? `<path d="M55 49 Q60 44.5 65 49" stroke="#2D1E17" stroke-width="2.4" stroke-linecap="round" fill="none"/>`
      : `<g>
           <ellipse cx="60" cy="49" rx="4.2" ry="3.4" fill="#1E293B" transform="rotate(6 60 49)"/>
           <circle cx="61" cy="47.8" r="1.2" fill="#FFFFFF"/>
         </g>`;

  const mouth =
    cfg.expression === 'calm'
      ? `<path d="M43 61.5 Q50 65.5 57 61.5" stroke="#9A4E44" stroke-width="2.5" stroke-linecap="round" fill="none"/>`
      : `<g>
           <path d="M41 59.5 Q50 70 59 59.5 Q50 61.5 41 59.5 Z" fill="#6B1D1B"/>
           <path d="M43.5 60.2 Q50 62 56.5 60.2" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round"/>
           <ellipse cx="50" cy="64.5" rx="4.8" ry="2.2" fill="#F07167"/>
         </g>`;

  const accessory =
    cfg.accessory === 'glasses'
      ? `<g stroke="#2563EB" stroke-width="2.8" fill="rgba(255,255,255,0.22)">
           <circle cx="40" cy="49" r="9.5"/>
           <circle cx="60" cy="49" r="9.5"/>
           <path d="M49.5 49 Q50 47.5 50.5 49" fill="none"/>
           <line x1="25" y1="45" x2="30.5" y2="47.5" stroke-linecap="round"/>
           <line x1="75" y1="45" x2="69.5" y2="47.5" stroke-linecap="round"/>
         </g>`
      : cfg.accessory === 'cap'
        ? `<g>
             <path d="M22 36 C24 14, 76 14, 78 36 Z" fill="#0F766E"/>
             <path d="M20 36 L82 36 C85 36, 84 41, 76 41 L24 41 Z" fill="#115E59"/>
           </g>`
        : cfg.accessory === 'headband'
          ? `<path d="M23 36 Q50 24 77 36" stroke="#F59E0B" stroke-width="5.5" stroke-linecap="round" fill="none"/>`
          : cfg.accessory === 'headphones'
            ? `<g>
                 <path d="M21 48 C21 14, 79 14, 79 48" stroke="#334155" stroke-width="4.5" fill="none"/>
                 <rect x="15.5" y="45" width="9" height="16" rx="4.5" fill="#0F172A"/>
                 <rect x="75.5" y="45" width="9" height="16" rx="4.5" fill="#0F172A"/>
               </g>`
            : '';

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
    <rect width="100" height="100" rx="50" fill="${cfg.bgColor}"/>
    ${hairBack}
    <!-- Ropa cálida redondeada -->
    <path d="M16 102 C18 75, 82 75, 84 102 Z" fill="${cfg.outfitColor}"/>
    <path d="M40 79 Q50 87 60 79" fill="none" stroke="rgba(255,255,255,0.4)" stroke-width="2.5" stroke-linecap="round"/>
    <!-- Cuello -->
    <rect x="43.5" y="69" width="13" height="12" rx="6" fill="${cfg.skinTone}"/>
    <!-- Orejas pequeñas y naturales -->
    <ellipse cx="26.5" cy="52.5" rx="4.8" ry="6" fill="${cfg.skinTone}"/>
    <ellipse cx="73.5" cy="52.5" rx="4.8" ry="6" fill="${cfg.skinTone}"/>
    <!-- Rostro cálido y redondeado -->
    <ellipse cx="50" cy="50" rx="23.5" ry="23.5" fill="${cfg.skinTone}"/>
    <!-- Mejillas sonrosadas -->
    <ellipse cx="34.5" cy="57" rx="5.5" ry="3.2" fill="#F28482" opacity="0.42"/>
    <ellipse cx="65.5" cy="57" rx="5.5" ry="3.2" fill="#F28482" opacity="0.42"/>
    <!-- Flequillo -->
    ${hairBangs}
    <!-- Ojos cálidos expresivos -->
    <g>
      <ellipse cx="40" cy="49" rx="4.2" ry="3.4" fill="#1E293B" transform="rotate(-6 40 49)"/>
      <circle cx="41" cy="47.8" r="1.2" fill="#FFFFFF"/>
      ${rightEye}
    </g>
    <!-- Cejas suaves -->
    <path d="M35 42.5 Q40 39.5 45 42" stroke="${cfg.hairColor}" stroke-width="2.2" stroke-linecap="round" fill="none"/>
    <path d="M55 42 Q60 39.5 65 42.5" stroke="${cfg.hairColor}" stroke-width="2.2" stroke-linecap="round" fill="none"/>
    <!-- Nariz pequeña suave -->
    <path d="M48 54.5 Q50 56 52 54.5" stroke="#C68B6B" stroke-width="1.8" stroke-linecap="round" fill="none"/>
    <!-- Sonrisa -->
    ${mouth}
    <!-- Accesorios -->
    ${accessory}
  </svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export const AVATARS: Record<string, { label: string; bg: string; accent: string; svg: string }> = {
  sol: { label: 'Nena con anteojos', bg: 'from-amber-200 to-orange-300', accent: 'border-t-amber-500', svg: '/images/avatars/girl-pigtails.jpg' },
  gato: { label: 'Nene con rulos', bg: 'from-sky-200 to-cyan-300', accent: 'border-t-sky-500', svg: '/images/avatars/boy-curly.jpg' },
  perro: { label: 'Nene con anteojos', bg: 'from-teal-200 to-emerald-300', accent: 'border-t-teal-500', svg: '/images/avatars/boy-glasses.jpg' },
  rana: { label: 'Adolescente auriculares', bg: 'from-emerald-200 to-teal-300', accent: 'border-t-emerald-500', svg: '/images/avatars/teen-headphones.png' },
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
  config,
}: {
  name: string;
  band: 'child' | 'teen';
  style: string;
  photo?: string;
  studentId?: string;
  config?: AvatarConfig;
}) {
  if (photo) return <img src={photo} alt={name} className="size-20 shrink-0 rounded-full object-cover ring-4 ring-white shadow-md" />;
  const ringBg = config?.bgColor;
  const preset = AVATARS[style] ?? AVATARS.perro!;
  return (
    <img
      src={preset.svg}
      alt={name}
      className="size-20 shrink-0 rounded-full object-cover ring-4 ring-white shadow-md"
      style={ringBg ? { backgroundColor: ringBg } : undefined}
    />
  );
}
