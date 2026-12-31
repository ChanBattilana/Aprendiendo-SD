import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ErrorBox, Page, Spinner, useLoad } from '../components/ui';
import { EXERCISES, MODULES, photoKey, type PhotoRef } from '../data/exercisesCatalog';
import { useAuth } from '../lib/auth';
import { getPhotos, getStudent, getSummary, removePhoto, uploadPhoto } from '../lib/data';
import type { MediaAsset } from '../lib/database.types';
import { errorText, supabase } from '../lib/supabase';
import { StudentForm } from './StudentForm';

const date = (d: string) => new Date(d).toLocaleString('es-AR', { dateStyle: 'short', timeStyle: 'short' });
const WANTED: PhotoRef[] = [...new Map(EXERCISES.flatMap((e) => (e.photo ? [[photoKey(e.photo), e.photo] as const] : []))).values()];
const CATEGORY = { word: 'Palabra', emotion: 'Emoción', articuleme: 'Boca' };

async function load(id: string) {
  const [student, summary, photos, logs, recent, links] = await Promise.all([
    getStudent(id), getSummary(id), getPhotos(id),
    supabase.from('home_routine_logs').select('*').eq('student_id', id).order('completed_at', { ascending: false }).limit(20),
    supabase.from('progress_events').select('*').eq('student_id', id).order('created_at', { ascending: false }).limit(15),
    supabase.from('therapist_student_links').select('*').eq('student_id', id).eq('status', 'active'),
  ]);
  const failed = logs.error ?? recent.error ?? links.error;
  if (failed) throw new Error(errorText(failed));
  const names = links.data?.length
    ? (await supabase.from('profiles').select('id, full_name, email').in('id', links.data.map((l) => l.therapist_id))).data ?? []
    : [];
  return { student, summary, photos, logs: logs.data ?? [], recent: recent.data ?? [], links: links.data ?? [], names };
}

export function Tracking() {
  const { id = '' } = useParams();
  const { profile } = useAuth();
  const nav = useNavigate();
  const { data, error, reload } = useLoad(() => load(id), [id]);
  const [note, setNote] = useState('');
  const [fail, setFail] = useState<string>();
  if (!data) return <Page title="Seguimiento" back="/">{error ? <ErrorBox text={error} /> : <Spinner />}</Page>;
  const { student, summary, photos, logs, recent, links, names } = data;
  if (!student) return <Page title="Seguimiento" back="/"><p>No tenés acceso a este alumno.</p></Page>;
  const isParent = student.parent_id === profile?.id;

  const act = async (fn: () => Promise<unknown>) => {
    try { await fn(); setFail(undefined); await reload(); }
    catch (e) { setFail(errorText(e as Error)); }
  };
  const check = async (q: PromiseLike<{ error: { message: string } | null }>) => {
    const { error: e } = await q;
    if (e) throw new Error(e.message);
  };
  const addLog = (e: FormEvent) => {
    e.preventDefault();
    void act(async () => { await check(supabase.from('home_routine_logs').insert({ student_id: id, activity_note: note.trim() })); setNote(''); });
  };

  return (
    <Page title={`Seguimiento de ${student.display_name}`} back="/">
      <ErrorBox text={error ?? fail} />
      <div className="flex flex-wrap gap-2">
        <Link className="btn-primary" to={`/alumno/${id}`}>Practicar</Link>
        <Link className="btn-soft" to={`/imprimir/${id}`}>Fichas para imprimir</Link>
      </div>

      <section className="card my-4 overflow-x-auto">
        <h2 className="mb-2 text-lg font-black">Progreso</h2>
        <table className="w-full text-left">
          <thead><tr><th>Módulo</th><th>Ejercicios logrados</th><th>Vueltas (3R)</th><th>Intentos</th><th>Aciertos</th></tr></thead>
          <tbody>{MODULES.map((m) => {
            const rows = summary.filter((r) => r.module_key === m.key);
            const total = EXERCISES.filter((e) => e.module === m.key).length;
            const cycle = Number(localStorage.getItem(`mis-pasos:cycle:${id}:${m.key}`)) || 1;
            const sum = (k: 'tries' | 'successes') => rows.reduce((t, r) => t + r[k], 0);
            return <tr key={m.key} className="border-t border-stone-200"><td className="py-2 font-bold text-slate-900">{m.title}</td><td>{rows.filter((r) => r.successes > 0).length} de {total}</td><td><span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-black text-amber-900">Vuelta {cycle}</span></td><td>{sum('tries')}</td><td>{sum('successes')}</td></tr>;
          })}</tbody>
        </table>
        <details className="mt-3"><summary className="cursor-pointer font-bold">Últimos intentos</summary>
          <ul>{recent.map((r) => {
            const ctx = (r.metadata as { context?: string } | null)?.context === 'clinic' ? 'consultorio' : 'casa';
            return <li key={r.id}>{date(r.created_at)} · {ctx} · {r.step_key} · intento {r.attempts} · {r.completed ? 'logrado' : 'a reintentar'}{r.last_score !== null && ` · ${r.last_score}%`}</li>;
          })}</ul>
          {recent.length === 0 && <p>Sin intentos todavía.</p>}
        </details>
      </section>

      <section className="card my-4">
        <h2 className="mb-2 text-lg font-black">Rutinas del hogar</h2>
        {isParent && (
          <form onSubmit={addLog} className="mb-3 flex gap-2">
            <input aria-label="Actividad" className="input" required maxLength={500} placeholder="Ej.: se vistió solo" value={note} onChange={(e) => setNote(e.target.value)} />
            <button className="btn-primary">Registrar</button>
          </form>
        )}
        <ul>{logs.map((l) => <li key={l.id}>{date(l.completed_at)} · {l.activity_note}</li>)}</ul>
        {logs.length === 0 && <p>Sin registros todavía.</p>}
      </section>

      <h2 className="text-lg font-black">{isParent ? 'Perfil y aprendizaje' : 'Fases y consonantes'}</h2>
      <StudentForm key={student.updated_at} student={student} onDone={() => void reload()} />

      {isParent && (
        <>
          <section className="card my-4">
            <h2 className="text-lg font-black">Psicopedagoga</h2>
            <p>Compartí este código: <strong className="rounded bg-slate-100 px-2 font-mono text-xl">{student.therapist_invite_code}</strong></p>
            <p className="text-sm text-slate-600">Quien lo tenga puede ver el progreso y cambiar fases.</p>
            {links.map((l) => {
              const t = names.find((n) => n.id === l.therapist_id);
              return <p key={l.id} className="mt-2">{t?.full_name || t?.email || 'Profesional vinculada'} <button className="btn-soft ml-2" onClick={() => void act(() => check(supabase.rpc('revoke_therapist', { p_link: l.id })))}>Quitar acceso</button></p>;
            })}
          </section>

          <section className="card my-4">
            <h2 className="text-lg font-black">Fotos de {student.display_name}</h2>
            <p className="mb-3 text-sm text-slate-600">Fotos reales, privadas. Los ejercicios “foto y palabra” y “emociones” aparecen cuando cargás la foto.</p>
            <ul className="grid gap-2 sm:grid-cols-2">
              {[{ category: 'portrait' as MediaAsset['category'], label: 'RETRATO' }, ...WANTED].map((w) => {
                const p = photos.get(w.category === 'portrait' ? 'portrait' : `${w.category}:${w.label}`);
                return (
                  <li key={`${w.category}:${w.label}`} className="flex items-center gap-3 rounded-xl border p-2">
                    {p ? <img src={p.url} alt={w.label} className="size-14 rounded-lg object-cover" /> : <span className="size-14 rounded-lg bg-slate-100" />}
                    <div className="grow text-sm">
                      <p className="font-bold">{w.category === 'portrait' ? 'Retrato' : `${CATEGORY[w.category]}: ${w.label}`}</p>
                      <input type="file" accept="image/*" aria-label={`Foto ${w.label}`} className="w-full" onChange={(e) => { const f = e.target.files?.[0]; if (f) void act(() => uploadPhoto(id, w.category, w.label, f)); }} />
                    </div>
                    {p?.student_id && <button className="btn-soft" onClick={() => void act(() => removePhoto(p))}>Quitar</button>}
                  </li>
                );
              })}
            </ul>
          </section>

          <button className="btn-soft mb-10" onClick={() => { if (confirm(`¿Borrar el perfil de ${student.display_name} y todo su progreso?`)) void act(async () => { for (const p of photos.values()) if (p.student_id) await removePhoto(p); await check(supabase.from('students').delete().eq('id', id)); nav('/'); }); }}>Borrar perfil</button>
        </>
      )}
    </Page>
  );
}
