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

const PHASE_LABELS: Record<number, { label: string; badge: string }> = {
  0: { label: 'FASE 0 · PREPARACIÓN', badge: 'from-emerald-600 to-teal-600' },
  1: { label: 'FASE 1 · TIEMPO Y EMOCIONES', badge: 'from-sky-600 to-teal-600' },
  2: { label: 'FASE 2 · LECTOESCRITURA', badge: 'from-amber-600 to-orange-500' },
  3: { label: 'FASE 3 · MATEMÁTICA FUNCIONAL', badge: 'from-rose-600 to-amber-500' },
};

const MODULE_ACCENTS: Record<string, string> = {
  posture: 'border-emerald-200 hover:border-emerald-500',
  emotions: 'border-amber-200 hover:border-amber-500',
  calendar: 'border-sky-200 hover:border-sky-500',
  vowels: 'border-rose-200 hover:border-rose-500',
  articulemes: 'border-pink-200 hover:border-pink-500',
  consonants: 'border-teal-200 hover:border-teal-500',
  syllables: 'border-indigo-200 hover:border-indigo-500',
  words: 'border-orange-200 hover:border-orange-500',
  tracing: 'border-violet-200 hover:border-violet-500',
  math: 'border-blue-200 hover:border-blue-500',
};

const PIN_KEY = 'mis-pasos:adult-pin';
const PIN_ENABLED_KEY = 'mis-pasos:pin-enabled';
const CYCLE_STORAGE_KEY = (studentId: string, modKey: string) => `mis-pasos:cycle:${studentId}:${modKey}`;

function getStoredCycle(studentId: string, modKey: string): number {
  const v = Number(localStorage.getItem(CYCLE_STORAGE_KEY(studentId, modKey)));
  return Number.isFinite(v) && v >= 1 ? v : 1;
}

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
              <header className="mb-8 flex flex-wrap items-center gap-4 rounded-[2rem] bg-gradient-to-br from-teal-700 via-teal-600 to-emerald-600 p-5 text-white shadow-lg sm:p-6">
                <Avatar name={student.display_name} band={student.age_band} style={student.avatar_style} photo={photos.get('portrait')?.url} />
                <div className="mr-auto space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-white/20 px-3 py-0.5 text-xs font-black tracking-widest text-white">
                      FASE {student.active_phase}
                    </span>
                    <span className="rounded-full bg-amber-400 px-3 py-0.5 text-xs font-black tracking-wider text-amber-950">
                      {done.size} {done.size === 1 ? 'LOGRO' : 'LOGROS'}
                    </span>
                  </div>
                  <h1 className="text-2xl font-black tracking-tight sm:text-3xl">HOLA, {student.display_name}</h1>
                </div>
                <button type="button" onClick={handleExit} className="rounded-2xl bg-white px-5 py-2.5 text-sm font-black text-teal-900 shadow-sm transition hover:bg-amber-50">SALIR</button>
              </header>
              {exitOpen && <AdultExitGate onClose={() => setExitOpen(false)} />}
              {[0, 1, 2, 3].map((phaseNum) => {
                const phaseMods = mods.filter((m) => m.phase === phaseNum);
                if (phaseMods.length === 0) return null;
                const phaseInfo = PHASE_LABELS[phaseNum] ?? { label: `FASE ${phaseNum}`, badge: 'from-teal-600 to-emerald-600' };
                return (
                  <section key={phaseNum} className="mb-8 space-y-4">
                    <div className="flex items-center gap-3">
                      <span className={`rounded-full bg-gradient-to-r ${phaseInfo.badge} px-4 py-1.5 text-xs font-black tracking-wider text-white shadow-sm`}>
                        {phaseInfo.label}
                      </span>
                      <div className="h-0.5 flex-1 rounded-full bg-amber-200/80" />
                    </div>
                    <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                      {phaseMods.map((m) => {
                        const items = available(m.key, a);
                        if (!items.length) return null;
                        const locked = isLocked(m.phase);
                        const doneCount = items.filter((e) => done.has(e.id)).length;
                        const isComplete = doneCount >= items.length && items.length > 0;
                        const pct = Math.round((doneCount / items.length) * 100);
                        const cycle = getStoredCycle(id, m.key);
                        const accent = MODULE_ACCENTS[m.key] ?? 'border-stone-300 hover:border-teal-600';
                        return (
                          <li key={m.key}>
                            {locked ? (
                              <div className="flex h-52 flex-col justify-between rounded-3xl border-2 border-stone-300/80 bg-stone-100 p-5 text-stone-500">
                                <span aria-hidden className="text-2xl">🔒</span>
                                <div>
                                  <p className="text-lg font-black">{m.title}</p>
                                  <p className="text-xs font-bold">PLAN REQUERIDO</p>
                                </div>
                              </div>
                            ) : (
                              <div className={`flex h-full min-h-[13rem] flex-col justify-between rounded-3xl border-2 bg-[#fffdf7] p-5 text-slate-900 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${accent}`}>
                                <Link to={`/alumno/${id}/${m.key}`} className="flex flex-col gap-3">
                                  <ModulePreview moduleKey={m.key} icon={m.icon} />
                                  <div>
                                    <p className="text-lg font-black leading-tight text-slate-900">{m.title}</p>
                                    <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-stone-200/90">
                                      <div className={`h-full rounded-full transition-all ${isComplete ? 'bg-amber-500' : 'bg-emerald-600'}`} style={{ width: `${pct}%` }} />
                                    </div>
                                    <p className="mt-1.5 flex items-center gap-1.5 text-xs font-bold text-slate-600">
                                      {doneCount === 0 && <span className="inline-block size-2 rounded-full bg-amber-400" />}
                                      <span>{doneCount} DE {items.length}{doneCount === 0 ? ' · SIN EMPEZAR' : ''}</span>
                                    </p>
                                  </div>
                                </Link>
                                {isComplete && (
                                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-amber-200/60 pt-2.5">
                                    <span className="text-[11px] font-black text-amber-700">★ VUELTA {cycle} COMPLETADA</span>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        localStorage.setItem(CYCLE_STORAGE_KEY(id, m.key), String(cycle + 1));
                                        nav(`/alumno/${id}/${m.key}`);
                                      }}
                                      className="rounded-xl bg-amber-100 px-3 py-1 text-[11px] font-black text-amber-900 hover:bg-amber-200"
                                    >
                                      REPASAR DE NUEVO
                                    </button>
                                  </div>
                                )}
                              </div>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  </section>
                );
              })}
              <div className="mt-4">
                <Link to={`/imprimir/${id}`} className="inline-flex items-center gap-4 rounded-3xl border-2 border-stone-300/90 bg-[#fffdf7] px-6 py-4 text-slate-900 shadow-sm transition hover:border-teal-600 hover:shadow-md">
                  <span className="grid size-12 place-items-center rounded-2xl border border-stone-200 bg-amber-50 text-2xl">🖨️</span>
                  <div>
                    <p className="text-lg font-black leading-tight">FICHAS IMPRIMIBLES</p>
                    <p className="mt-0.5 text-xs font-bold text-slate-500">MATERIAL PARA PAPEL</p>
                  </div>
                </Link>
              </div>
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
