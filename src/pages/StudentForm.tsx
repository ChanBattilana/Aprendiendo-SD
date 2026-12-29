import { useState, type FormEvent } from 'react';
import {
  Avatar,
  ErrorBox,
  loadAvatarConfig,
  saveAvatarConfig,
  type AvatarAccessory,
  type AvatarConfig,
  type AvatarExpression,
  type AvatarHairStyle,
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
  const [avatar] = useState(student?.avatar_style ?? 'sol');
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

          {/* Creador de Avatar estilo Bitmoji inclusivo */}
          <div className="space-y-4 rounded-3xl border border-amber-200/80 bg-[#fbf7ee] p-5">
            <div className="flex items-center gap-4">
              <Avatar name={name || 'A'} band={band} style={avatar} config={avatarConfig} />
              <div>
                <p className="text-sm font-black uppercase tracking-wide text-slate-900">Avatar personalizado</p>
                <p className="text-xs font-semibold text-slate-600">
                  Elegí piel, pelo, ropa y accesorios para representar a {name || 'tu hijo/a'}.
                </p>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <p className="mb-1.5 text-xs font-black uppercase text-slate-600">Piel</p>
                <div className="flex gap-2">
                  {SKIN_TONES.map((c) => (
                    <button key={c} type="button" onClick={() => setCfg('skinTone', c)}
                      className={`size-8 rounded-full border-2 transition ${avatarConfig.skinTone === c ? 'scale-110 border-slate-900' : 'border-white'}`}
                      style={{ backgroundColor: c }} />
                  ))}
                </div>
              </div>
              <div>
                <p className="mb-1.5 text-xs font-black uppercase text-slate-600">Pelo</p>
                <div className="flex gap-2">
                  {HAIR_COLORS.map((c) => (
                    <button key={c} type="button" onClick={() => setCfg('hairColor', c)}
                      className={`size-8 rounded-full border-2 transition ${avatarConfig.hairColor === c ? 'scale-110 border-slate-900' : 'border-white'}`}
                      style={{ backgroundColor: c }} />
                  ))}
                </div>
              </div>
              <div>
                <p className="mb-1.5 text-xs font-black uppercase text-slate-600">Remera / Buzo</p>
                <div className="flex flex-wrap gap-2">
                  {OUTFIT_COLORS.map((c) => (
                    <button key={c} type="button" onClick={() => setCfg('outfitColor', c)}
                      className={`size-8 rounded-full border-2 transition ${avatarConfig.outfitColor === c ? 'scale-110 border-slate-900' : 'border-white'}`}
                      style={{ backgroundColor: c }} />
                  ))}
                </div>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <p className="mb-1.5 text-xs font-black uppercase text-slate-600">Corte</p>
                <div className="flex flex-wrap gap-1.5">
                  {HAIR_STYLES.map((s) => (
                    <button key={s.id} type="button" onClick={() => setCfg('hairStyle', s.id)}
                      className={`rounded-xl px-2.5 py-1 text-xs font-bold border ${avatarConfig.hairStyle === s.id ? 'bg-teal-700 text-white border-teal-800' : 'bg-white text-slate-700 border-stone-200'}`}>
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <p className="mb-1.5 text-xs font-black uppercase text-slate-600">Accesorio</p>
                <div className="flex flex-wrap gap-1.5">
                  {ACCESSORIES.map((a) => (
                    <button key={a.id} type="button" onClick={() => setCfg('accessory', a.id)}
                      className={`rounded-xl px-2.5 py-1 text-xs font-bold border ${avatarConfig.accessory === a.id ? 'bg-amber-600 text-white border-amber-700' : 'bg-white text-slate-700 border-stone-200'}`}>
                      {a.label}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <p className="mb-1.5 text-xs font-black uppercase text-slate-600">Expresión</p>
                <div className="flex flex-wrap gap-1.5">
                  {EXPRESSIONS.map((ex) => (
                    <button key={ex.id} type="button" onClick={() => setCfg('expression', ex.id)}
                      className={`rounded-xl px-2.5 py-1 text-xs font-bold border ${avatarConfig.expression === ex.id ? 'bg-emerald-600 text-white border-emerald-700' : 'bg-white text-slate-700 border-stone-200'}`}>
                      {ex.label}
                    </button>
                  ))}
                </div>
              </div>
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
