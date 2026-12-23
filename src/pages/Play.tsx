import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ExerciseView, resolveContent, type Attempt } from '../components/ExerciseView';
import { Avatar, ErrorBox, Spinner, useLoad } from '../components/ui';
import { available, MODULES, photoKey, unlockedExercises, type Exercise, type ModuleKey } from '../data/exercisesCatalog';
import { DEFAULT_ASSETS_BY_KEY } from '../data/defaultAssets';
import { useAuth } from '../lib/auth';
import { BILLING_ENFORCED, getSubscriptions, hasActiveSubscription } from '../lib/billing';
import { getPhotos, getStudent, getSummary, saveAttempt, type Photo } from '../lib/data';
import type { Student } from '../lib/database.types';
import { getRate, preload, RATES, say, setRate, soundOk, soundRetry, stop } from '../lib/audio';


async function load(id: string) {
  const [student, summary, photos, subs] = await Promise.all([
    getStudent(id),
    getSummary(id),
    getPhotos(id),
    BILLING_ENFORCED ? getSubscriptions().catch(() => []) : Promise.resolve([]),
  ]);
  return {
    student,
    photos,
    done: new Set(summary.filter((r) => r.successes > 0).map((r) => r.step_key)),
    premiumActive: !BILLING_ENFORCED || hasActiveSubscription(subs),
  };
}

const PIN_KEY = 'mis-pasos:adult-pin';
const PIN_ENABLED_KEY = 'mis-pasos:pin-enabled';

export function Play() {
  const { id = '', module } = useParams();
  const nav = useNavigate();
  const [exitOpen, setExitOpen] = useState(false);
  const { profile } = useAuth();
  const { data, error, reload } = useLoad(() => load(id), [id]);
  if (error) return <div className="p-6"><ErrorBox text={error} /><button className="btn-primary mt-3" onClick={() => void reload()}>PROBÁ OTRA VEZ</button></div>;
  if (!data) return <Spinner />;
  const { student, photos, done, premiumActive } = data;
  if (!student) return <p className="p-6">NO ENCONTRAMOS ESTE PERFIL. <Link to="/" className="underline">VOLVER</Link></p>;
  const isLocked = (phase: number) => phase >= 2 && profile?.role === 'parent' && !premiumActive;
  const a = { consonants: student.enabled_consonants, photos: new Set(photos.keys()), done };
  // Mostramos todos los módulos habilitados para que el alumno y tutor puedan explorar el camino completo.
  const mods = MODULES.filter((m) => student.enabled_modules.includes(m.key));
  const current = mods.find((m) => m.key === module && !isLocked(m.phase));

  const handleExit = () => {
    const pinEnabled = localStorage.getItem(PIN_ENABLED_KEY) === 'true' && /^\d{4}$/.test(localStorage.getItem(PIN_KEY) ?? '');
    if (pinEnabled) setExitOpen(true);
    else nav('/');
  };

  return (
    <div data-band={student.age_band} className="min-h-screen bg-[#f7f3e9] uppercase">
      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        {current
          ? <Session key={current.key} student={student} module={current.key} title={current.title} photos={photos} initialDone={done} />
          : (
            <>
              <header className="mb-8 flex flex-wrap items-center gap-4 rounded-3xl border border-slate-200/80 bg-white p-4 shadow-sm">
                <Avatar name={student.display_name} band={student.age_band} style={student.avatar_style} photo={photos.get('portrait')?.url} />
                <div className="mr-auto">
                  <p className="text-xs font-extrabold tracking-widest text-indigo-600">MI CAMINO · FASE {student.active_phase}</p>
                  <h1 className="text-2xl font-black text-slate-900 sm:text-3xl">HOLA, {student.display_name}</h1>
                </div>
                <button type="button" onClick={handleExit} className="btn-soft text-sm">SALIR</button>
              </header>
              {exitOpen && <AdultExitGate onClose={() => setExitOpen(false)} />}
              <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {mods.map((m) => {
                  const items = available(m.key, a);
                  if (!items.length) return null;
                  const locked = isLocked(m.phase);
                  const doneCount = items.filter((e) => done.has(e.id)).length;
                  const pct = Math.round((doneCount / items.length) * 100);
                  return (
                    <li key={m.key}>
                      {locked ? (
                        <div className="flex h-48 flex-col justify-between rounded-3xl border border-stone-300/80 bg-stone-100 p-5 text-stone-500">
                          <span aria-hidden className="text-2xl">🔒</span>
                          <div>
                            <p className="text-lg font-black">{m.title}</p>
                            <p className="text-xs font-bold">PLAN REQUERIDO</p>
                          </div>
                        </div>
                      ) : (
                        <Link to={`/alumno/${id}/${m.key}`} className="flex h-48 flex-col justify-between rounded-3xl border border-stone-300/90 bg-[#fffdf7] p-5 text-slate-900 shadow-sm transition hover:-translate-y-0.5 hover:border-teal-600 hover:shadow-md">
                          <ModulePreview moduleKey={m.key} icon={m.icon} />
                          <div>
                            <p className="text-lg font-black leading-tight text-slate-900">{m.title}</p>
                            <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-stone-200/90">
                              <div className="h-full rounded-full bg-emerald-600 transition-all" style={{ width: `${pct}%` }} />
                            </div>
                            <p className="mt-1.5 flex items-center gap-1.5 text-xs font-bold text-slate-600">
                              {doneCount === 0 && <span className="inline-block size-2 rounded-full bg-amber-400" />}
                              <span>{doneCount} DE {items.length}{doneCount === 0 ? ' · SIN EMPEZAR' : ''}</span>
                            </p>
                          </div>
                        </Link>
                      )}
                    </li>
                  );
                })}
                <li>
                  <Link to={`/imprimir/${id}`} className="flex h-48 flex-col justify-between rounded-3xl border border-stone-300/90 bg-[#fffdf7] p-5 text-slate-900 shadow-sm transition hover:-translate-y-0.5 hover:border-teal-600 hover:shadow-md">
                    <span className="grid size-11 place-items-center rounded-xl border border-stone-200 bg-amber-50 text-2xl">🖨️</span>
                    <div>
                      <p className="text-lg font-black leading-tight">FICHAS IMPRIMIBLES</p>
                      <p className="mt-1 text-xs font-bold text-slate-500">MATERIAL PARA PAPEL</p>
                    </div>
                  </Link>
                </li>
              </ul>
              {mods.length === 0 && <p className="card">TODAVÍA NO HAY ACTIVIDADES HABILITADAS.</p>}
            </>
          )}
      </div>
    </div>
  );
}

function Session({ student, module, title, photos, initialDone }: { student: Student; module: ModuleKey; title: string; photos: Map<string, Photo>; initialDone: Set<string> }) {
  const nav = useNavigate();
  const [done, setDone] = useState(() => new Set(initialDone));
  const availability = { consonants: student.enabled_consonants, photos: new Set(photos.keys()), done };
  const items = available(module, availability);
  const open = unlockedExercises(module, availability);
  const [currentId, setCurrentId] = useState(() => (items.find((e) => open.has(e.id) && !done.has(e.id)) ?? items[0])?.id);
  const current = items.find((e) => e.id === currentId);
  if (!current) return <p className="card">NO HAY EJERCICIOS TODAVÍA. <Link to={`/alumno/${student.id}`} className="underline">VOLVER</Link></p>;

  const next = () => {
    const i = items.indexOf(current);
    const rest = [...items.slice(i + 1), ...items.slice(0, i)].filter((e) => open.has(e.id));
    const pending = rest.find((e) => !done.has(e.id));
    if (pending) setCurrentId(pending.id);
    else nav(`/alumno/${student.id}`);
  };
  return (
    <>
      <header className="mb-3 flex items-center gap-3">
        <Link to={`/alumno/${student.id}`} className="btn-soft">← VOLVER</Link>
        <h1 className="mr-auto text-2xl font-black">{title}</h1>
        <span className="font-bold">{items.filter((e) => done.has(e.id)).length} / {items.length}</span>
      </header>
      <nav aria-label="EJERCICIOS" className="mb-4 flex gap-1 overflow-x-auto p-1">
        {items.map((e, i) => (
          <button key={e.id} disabled={!open.has(e.id)} aria-current={e.id === current.id} aria-label={`EJERCICIO ${i + 1}`} onClick={() => setCurrentId(e.id)}
            className={`size-10 shrink-0 rounded-full border-2 text-sm font-black disabled:opacity-30 ${done.has(e.id) ? 'border-emerald-600 bg-emerald-100' : 'border-slate-300 bg-white'} ${e.id === current.id ? 'ring-4 ring-indigo-600' : ''}`}>{i + 1}</button>
        ))}
      </nav>
      <Step key={current.id} exercise={current} studentId={student.id} photo={current.photo ? photos.get(photoKey(current.photo)) : undefined}
        onDone={() => setDone((d) => new Set(d).add(current.id))} onNext={next} />
    </>
  );
}

function ModulePreview({ moduleKey, icon }: { moduleKey: ModuleKey; icon: string }) {
  if (moduleKey === 'vowels') {
    return (
      <div className="flex gap-1.5">
        {['A', 'E', 'I', 'O', 'U'].map((v) => (
          <span key={v} className="grid size-8 place-items-center rounded-lg border border-stone-200 bg-amber-50 text-sm font-black text-rose-700 shadow-2xs">{v}</span>
        ))}
      </div>
    );
  }
  if (moduleKey === 'articulemes') {
    return (
      <div className="flex gap-1.5">
        {['A', 'O', 'E'].map((k) => {
          const src = DEFAULT_ASSETS_BY_KEY.get(`articuleme:${k}`)?.url;
          return src ? <img key={k} src={src} alt="" className="size-10 rounded-xl border border-stone-200 object-cover" /> : null;
        })}
      </div>
    );
  }
  if (moduleKey === 'emotions') {
    return (
      <div className="flex gap-1.5">
        {['FELIZ', 'TRISTE', 'ENOJADO'].map((k) => {
          const src = DEFAULT_ASSETS_BY_KEY.get(`emotion:${k}`)?.url;
          return src ? <img key={k} src={src} alt="" className="size-10 rounded-xl border border-stone-200 object-cover" /> : null;
        })}
      </div>
    );
  }
  if (moduleKey === 'syllables') {
    return (
      <div className="flex gap-1 text-xl font-black tracking-wide">
        <span className="text-sky-700">MA</span><span className="text-rose-600">PE</span>
      </div>
    );
  }
  if (moduleKey === 'math') {
    return <span className="inline-grid h-10 w-14 place-items-center rounded-xl border border-stone-200 bg-amber-50 text-base font-black text-rose-700">123</span>;
  }
  return <span className="grid size-11 place-items-center rounded-xl border border-stone-200 bg-amber-50 text-xl font-black text-teal-800">{icon}</span>;
}

function AdultExitGate({ onClose }: { onClose: () => void }) {
  const nav = useNavigate();
  const savedPin = useMemo(() => localStorage.getItem(PIN_KEY) ?? '', []);
  const [value, setValue] = useState('');
  const [error, setError] = useState(false);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (value.trim() !== savedPin) {
      setError(true);
      return;
    }
    nav('/');
  };

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="adult-exit-title" className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 normal-case">
      <form onSubmit={submit} className="card w-full max-w-sm space-y-3 bg-white">
        <h2 id="adult-exit-title" className="text-xl font-black text-slate-900">Salida al panel adulto</h2>
        <p className="text-sm text-slate-600">Ingresá tu PIN de 4 dígitos para salir del modo alumno.</p>
        <input
          autoFocus
          inputMode="numeric"
          type="password"
          maxLength={4}
          className="input"
          placeholder="PIN de 4 dígitos"
          value={value}
          onChange={(e) => { setValue(e.target.value); setError(false); }}
        />
        {error && <p className="text-sm font-bold text-rose-700">No coincide. Intentá de nuevo.</p>}
        <div className="flex justify-end gap-2">
          <button type="button" className="btn-soft" onClick={onClose}>Cancelar</button>
          <button type="submit" className="btn-primary">Salir</button>
        </div>
      </form>
    </div>
  );
}

function Step({ exercise: e, studentId, photo, onDone, onNext }: { exercise: Exercise; studentId: string; photo?: Photo; onDone: () => void; onNext: () => void }) {
  const { profile } = useAuth();
  const content = useMemo(() => resolveContent(e), [e]);
  const prompt = content.prompt ?? e.prompt;
  const speak = content.speak ?? e.speak;
  const [tries, setTries] = useState(0);
  const [feedback, setFeedback] = useState<'ok' | 'retry' | null>(null);
  const [rate, setSpeed] = useState(getRate);
  const [pending, setPending] = useState<Parameters<typeof saveAttempt>[0][]>([]);

  useEffect(() => { preload([speak]); void say(speak); return stop; }, [speak]);

  const persist = async (queue: Parameters<typeof saveAttempt>[0][]) => {
    const failed: typeof queue = [];
    for (const row of queue) { try { await saveAttempt(row); } catch { failed.push(row); } }
    setPending(failed);
  };
  const attempt = (a: Attempt) => {
    const n = tries + 1;
    setTries(n);
    setFeedback(a.ok ? 'ok' : 'retry');
    if (a.ok) { soundOk(); onDone(); } else soundRetry();
    void persist([...pending, {
      student_id: studentId,
      module_key: e.module,
      step_key: e.id,
      attempts: n,
      completed: a.ok,
      last_score: a.score,
      metadata: { answer: a.answer, context: profile?.role === 'therapist' ? 'clinic' : 'home' },
    }]);
  };

  return (
    <main className="card space-y-5">
      <p className="text-center text-sm font-bold text-slate-600">{e.stepTitle}</p>
      <h2 className="text-center text-3xl font-black">{prompt}</h2>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <button className="btn-primary text-xl" onClick={() => void say(speak)}>🔊 ESCUCHAR</button>
        <label className="text-sm font-bold">VELOCIDAD{' '}
          <select className="rounded-lg border-2 p-2" value={rate} onChange={(ev) => { const r = Number(ev.target.value); setRate(r); setSpeed(r); }}>
            {RATES.map((r) => <option key={r} value={r}>{r}X</option>)}
          </select>
        </label>
      </div>
      {photo && <img src={photo.url} alt="" className="mx-auto max-h-64 rounded-2xl object-contain" />}
      {e.content.kind === 'calendar' && ['today', 'tomorrow', 'yesterday'].includes(e.content.cal) && <Days />}
      <ExerciseView content={content} done={feedback === 'ok'} onAttempt={attempt} />
      <div aria-live="polite" className="min-h-16 text-center">
        {feedback === 'ok' && <p className="text-3xl font-black text-emerald-700">★ MUY BIEN</p>}
        {feedback === 'retry' && e.content.kind !== 'trace' && <p className="text-2xl font-black text-amber-800">CASI. ESCUCHÁ Y PROBÁ OTRA VEZ</p>}
      </div>
      {pending.length > 0 && <p role="alert" className="rounded-xl bg-amber-50 p-3 text-center font-bold text-amber-900">NO SE PUDO GUARDAR. <button className="underline" onClick={() => void persist(pending)}>REINTENTAR</button></p>}
      <div className="text-center">
        <button className={feedback === 'ok' ? 'btn-primary w-full max-w-xs text-2xl py-4 shadow-md' : 'btn-soft'} disabled={pending.length > 0} onClick={onNext}>
          {feedback === 'ok' ? 'SIGUIENTE →' : 'SALTAR →'}
        </button>
      </div>
    </main>
  );
}

/** Solo HOY y AYER figuran como pasados; MAÑANA nunca aparece cumplido. */
function Days() {
  return (
    <ul className="grid grid-cols-3 gap-2 text-center font-black">
      <li className="rounded-2xl bg-slate-100 p-3">AYER<br /><span aria-hidden>✓</span> YA PASÓ</li>
      <li className="rounded-2xl border-4 border-sky-600 bg-sky-100 p-3">HOY<br />ESTAMOS ACÁ</li>
      <li className="rounded-2xl border-4 border-dashed border-slate-300 p-3">MAÑANA<br />TODAVÍA NO</li>
    </ul>
  );
}
