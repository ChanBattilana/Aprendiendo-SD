import { useState, type FormEvent } from 'react';
import { AVATARS, ErrorBox } from '../components/ui';
import { CONSONANTS, MODULES } from '../data/exercisesCatalog';
import { useAuth } from '../lib/auth';
import type { AgeBand, Student } from '../lib/database.types';
import { errorText, supabase } from '../lib/supabase';

const PHASES = ['0 · Postura', '1 · Tiempo', '2 · Lectoescritura', '3 · Matemática funcional'];
const toggle = (list: string[], v: string) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

export function StudentForm({ student, onDone }: { student?: Student; onDone: () => void }) {
  const { profile } = useAuth();
  const isParent = !student || student.parent_id === profile?.id;
  const [name, setName] = useState(student?.display_name ?? '');
  const [band, setBand] = useState<AgeBand>(student?.age_band ?? 'child');
  const [avatar, setAvatar] = useState(student?.avatar_style ?? 'sol');
  const [phase, setPhase] = useState(student?.active_phase ?? 0);
  const [mods, setMods] = useState<string[]>(student?.enabled_modules ?? MODULES.map((m) => m.key));
  const [cons, setCons] = useState<string[]>(student?.enabled_consonants ?? ['M', 'P']);
  const [error, setError] = useState<string>();
  const [saved, setSaved] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const teaching = { active_phase: phase, enabled_consonants: cons };
    const full = { ...teaching, display_name: name.trim(), age_band: band, avatar_style: avatar, enabled_modules: mods };
    const { error: err } = student
      ? await supabase.from('students').update(isParent ? full : teaching).eq('id', student.id).select('id').single()
      : await supabase.from('students').insert({ ...full, parent_id: profile!.id }).select('id').single();
    if (err) return setError(errorText(err));
    setError(undefined); setSaved(true); onDone();
  };

  return (
    <form onSubmit={(e) => void submit(e)} onChange={() => setSaved(false)} className="card my-4 space-y-4">
      {isParent && (
        <>
          <label className="block font-bold">Nombre<input className="input" required maxLength={40} value={name} onChange={(e) => setName(e.target.value)} /></label>
          <label className="block font-bold">Edad
            <select className="input" value={band} onChange={(e) => setBand(e.target.value as AgeBand)}>
              <option value="child">2 a 10 años</option><option value="teen">11 a 17 años</option>
            </select>
          </label>
          {band === 'child' && (
            <fieldset><legend className="font-bold">Avatar</legend>
              {Object.entries(AVATARS).map(([k, a]) => (
                <button type="button" key={k} aria-pressed={avatar === k} aria-label={k} onClick={() => setAvatar(k)} className={`btn mr-2 text-3xl ${avatar === k ? 'bg-indigo-100 ring-4 ring-indigo-600' : 'bg-slate-100'}`}>{a.emoji}</button>
              ))}
            </fieldset>
          )}
        </>
      )}
      <label className="block font-bold">Fase habilitada (incluye las anteriores)
        <select className="input" value={phase} onChange={(e) => setPhase(Number(e.target.value))}>
          {PHASES.map((p, i) => <option key={p} value={i}>{p}</option>)}
        </select>
      </label>
      <fieldset><legend className="font-bold">Consonantes activas</legend>
        <div className="flex flex-wrap gap-2">{CONSONANTS.map((c) => (
          <button type="button" key={c} aria-pressed={cons.includes(c)} onClick={() => { setCons(toggle(cons, c)); setSaved(false); }} className={cons.includes(c) ? 'btn-primary' : 'btn-soft'}>{c}</button>
        ))}</div>
      </fieldset>
      {isParent && (
        <fieldset><legend className="font-bold">Módulos</legend>
          <div className="flex flex-wrap gap-2">{MODULES.map((m) => (
            <button type="button" key={m.key} aria-pressed={mods.includes(m.key)} onClick={() => { setMods(toggle(mods, m.key)); setSaved(false); }} className={mods.includes(m.key) ? 'btn-primary' : 'btn-soft'}>{m.title}</button>
          ))}</div>
        </fieldset>
      )}
      <ErrorBox text={error} />
      <button className="btn-primary">{student ? 'Guardar cambios' : 'Crear perfil'}</button>
      {saved && student && <span role="status" className="ml-3 font-bold text-emerald-700">Guardado</span>}
    </form>
  );
}
