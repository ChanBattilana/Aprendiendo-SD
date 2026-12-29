import { useState, type FormEvent } from 'react';
import {
  AVATARS,
  Avatar,
  ErrorBox,
  loadAvatarConfig,
  saveAvatarConfig,
  type AvatarConfig,
} from '../components/ui';
import { CONSONANTS, MODULES } from '../data/exercisesCatalog';
import { useAuth } from '../lib/auth';
import type { AgeBand, Student } from '../lib/database.types';
import { errorText, supabase } from '../lib/supabase';

const PHASES = ['0 · Postura', '1 · Tiempo', '2 · Lectoescritura', '3 · Matemática funcional'];
const toggle = (list: string[], v: string) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

const SKIN_TONES = ['#F5D0B5', '#F1C6A4', '#E8B896', '#D49A74', '#B57B54'];
const HAIR_COLORS = ['#241812', '#4A3122', '#6E472B', '#A67C4E', '#C99E67'];
const OUTFIT_COLORS = ['#0D9488', '#EA580C', '#E11D48', '#2563EB', '#059669', '#334155'];
const HAIR_STYLES: Array<{ id: AvatarHairStyle; label: string }> = [
  { id: 'short', label: 'Corto' },
  { id: 'fade', label: 'Fade' },
  { id: 'curly', label: 'Rulos' },
  { id: 'bob', label: 'Bob' },
  { id: 'long', label: 'Largo' },
  { id: 'bun', label: 'Rodete' },
];
const ACCESSORIES: Array<{ id: AvatarAccessory; label: string }> = [
  { id: 'none', label: 'Ninguno' },
  { id: 'glasses', label: 'Anteojos' },
  { id: 'cap', label: 'Gorra' },
  { id: 'headband', label: 'Vincha' },
  { id: 'headphones', label: 'Auriculares' },
];
const EXPRESSIONS: Array<{ id: AvatarExpression; label: string }> = [
  { id: 'smile', label: 'Sonrisa' },
  { id: 'wink', label: 'Guiño' },
  { id: 'calm', label: 'Tranquilo' },
];

export function StudentForm({ student, onDone }: { student?: Student; onDone: () => void }) {
  const { profile } = useAuth();
  const isParent = !student || student.parent_id === profile?.id;
  const [name, setName] = useState(student?.display_name ?? '');
  const [age, setAge] = useState<number>(() => {
    if (student) {
      const saved = Number(localStorage.getItem(`mis-pasos:age:${student.id}`));
      if (saved >= 2 && saved <= 17) return saved;
      return student.age_band === 'teen' ? 12 : 6;
    }
    return 6;
  });
  const band: AgeBand = age >= 11 ? 'teen' : 'child';
  const [avatar, setAvatar] = useState(student?.avatar_style ?? 'perro');
  const [avatarConfig, setAvatarConfig] = useState<AvatarConfig>(() =>
    loadAvatarConfig(student?.id, student?.avatar_style ?? 'sol')
  );
  const [phase, setPhase] = useState(student?.active_phase ?? 0);
  const [mods, setMods] = useState<string[]>(student?.enabled_modules ?? MODULES.map((m) => m.key));
  const [cons, setCons] = useState<string[]>(student?.enabled_consonants ?? ['M', 'P']);
  const [error, setError] = useState<string>();
  const [saved, setSaved] = useState(false);

  const setCfg = <K extends keyof AvatarConfig>(key: K, value: AvatarConfig[K]) => {
    setAvatarConfig((prev) => ({ ...prev, [key]: value }));
    setSaved(false);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const teaching = { active_phase: phase, enabled_consonants: cons };
    const full = { ...teaching, display_name: name.trim(), age_band: band, avatar_style: avatar, enabled_modules: mods };
    const { data, error: err } = student
      ? await supabase.from('students').update(isParent ? full : teaching).eq('id', student.id).select('id').single()
      : await supabase.from('students').insert({ ...full, parent_id: profile!.id }).select('id').single();
    if (err) return setError(errorText(err));
    if (data?.id) {
      localStorage.setItem(`mis-pasos:age:${data.id}`, String(age));
      saveAvatarConfig(data.id, avatarConfig);
    }
    setError(undefined);
    setSaved(true);
    onDone();
  };

  return (
    <form onSubmit={(e) => void submit(e)} onChange={() => setSaved(false)} className="card my-4 space-y-5 rounded-3xl border border-stone-200 bg-white shadow-sm">
      {isParent && (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block font-bold text-slate-800">
              Nombre
              <input className="input mt-1" required maxLength={40} value={name} onChange={(e) => setName(e.target.value)} />
            </label>
            <label className="block font-bold text-slate-800">
              Edad (años)
              <select className="input mt-1" value={age} onChange={(e) => setAge(Number(e.target.value))}>
                {Array.from({ length: 16 }, (_, i) => i + 2).map((n) => (
                  <option key={n} value={n}>{n} años</option>
                ))}
              </select>
            </label>
          </div>

          {/* Selector de Avatar ilustrado inclusivo (estilo Bitmoji real) */}
          <div className="space-y-4 rounded-3xl border border-amber-200/80 bg-[#fbf7ee] p-5">
            <div className="flex items-center gap-4">
              <Avatar name={name || 'A'} band={band} style={avatar} config={avatarConfig} />
              <div>
                <p className="text-sm font-black uppercase tracking-wide text-slate-900">Elegí el avatar</p>
                <p className="text-xs font-semibold text-slate-600">
                  Ilustraciones cálidas e inclusivas para representar a {name || 'tu hijo/a'}.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {Object.entries(AVATARS).map(([key, item]) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={avatar === key}
                  onClick={() => { setAvatar(key); setSaved(false); }}
                  className={`flex flex-col items-center gap-2 rounded-2xl border-2 bg-white p-3 transition ${
                    avatar === key ? 'border-teal-600 ring-4 ring-teal-100 shadow-sm' : 'border-stone-200 hover:border-teal-400'
                  }`}
                >
                  <img src={item.svg} alt={item.label} className="size-16 rounded-full object-cover shadow-sm" />
                  <span className="text-center text-xs font-bold text-slate-700">{item.label}</span>
                </button>
              ))}
            </div>
          </div>
        </>
      )}

      <label className="block font-bold">Fase habilitada (incluye las anteriores)
        <select className="input mt-1" value={phase} onChange={(e) => setPhase(Number(e.target.value))}>
          {PHASES.map((p, i) => <option key={p} value={i}>{p}</option>)}
        </select>
      </label>
      <fieldset><legend className="mb-1 font-bold">Consonantes activas</legend>
        <div className="flex flex-wrap gap-2">{CONSONANTS.map((c) => (
          <button type="button" key={c} aria-pressed={cons.includes(c)} onClick={() => { setCons(toggle(cons, c)); setSaved(false); }} className={cons.includes(c) ? 'btn-primary bg-teal-700' : 'btn-soft'}>{c}</button>
        ))}</div>
      </fieldset>
      {isParent && (
        <fieldset><legend className="mb-1 font-bold">Módulos</legend>
          <div className="flex flex-wrap gap-2">{MODULES.map((m) => (
            <button type="button" key={m.key} aria-pressed={mods.includes(m.key)} onClick={() => { setMods(toggle(mods, m.key)); setSaved(false); }} className={mods.includes(m.key) ? 'btn-primary bg-teal-700' : 'btn-soft'}>{m.title}</button>
          ))}</div>
        </fieldset>
      )}
      <ErrorBox text={error} />
      <button className="btn-primary bg-teal-700 hover:bg-teal-800">{student ? 'Guardar cambios' : 'Crear perfil'}</button>
      {saved && student && <span role="status" className="ml-3 font-bold text-emerald-700">Guardado</span>}
    </form>
  );
}
