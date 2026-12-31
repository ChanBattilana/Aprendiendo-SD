import { useMemo, useState } from 'react';
import type { Exercise } from '../data/exercisesCatalog';
import { glyphById } from '../data/glyphs';
import { TracingCanvas } from '../modules/tracing/TracingCanvas';
import { resolveCalendar, type Resolved } from '../lib/calendar';

export type Attempt = { ok: boolean; score: number; answer: string };

function shuffle<T>(a: readonly T[]): T[] {
  const r = [...a];
  for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j]!, r[i]!]; }
  return r;
}
const BILLS = [100, 200, 500, 1000];
export const resolveContent = (e: Exercise): Resolved => (e.content.kind === 'calendar' ? resolveCalendar(e.content.cal, e.content.offset) : e.content);

const Big = 'min-h-24 min-w-24 rounded-3xl border-2 border-stone-200 bg-white px-5 py-3 font-black text-slate-900 shadow-sm transition hover:-translate-y-0.5 hover:border-teal-600 hover:bg-teal-50/40 disabled:opacity-40';

function Choice({ options, answer, big, done, onAttempt }: { options: string[]; answer: string; big?: boolean; done: boolean; onAttempt: (a: Attempt) => void }) {
  const order = useMemo(() => shuffle(options), [options.join('|')]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="flex flex-wrap justify-center gap-4">
      {order.map((o) => (
        <button key={o} disabled={done && o !== answer} className={`${Big} ${big ? 'min-h-32 min-w-32 text-6xl' : 'text-2xl'} ${done && o === answer ? '!border-emerald-600 !bg-emerald-100' : ''}`}
          onClick={() => !done && onAttempt({ ok: o === answer, score: o === answer ? 100 : 0, answer: o })}>{o}</button>
      ))}
    </div>
  );
}

function Build({ tiles, answer, done, onAttempt }: { tiles: string[]; answer: string[]; done: boolean; onAttempt: (a: Attempt) => void }) {
  const order = useMemo(() => shuffle(tiles), [tiles.join('|')]); // eslint-disable-line react-hooks/exhaustive-deps
  const [picked, setPicked] = useState<number[]>([]);
  const add = (i: number) => {
    const next = [...picked, i];
    setPicked(next);
    if (next.length < answer.length) return;
    const made = next.map((n) => order[n]!);
    const ok = made.every((t, n) => t === answer[n]);
    onAttempt({ ok, score: Math.round((100 * made.filter((t, n) => t === answer[n]).length) / answer.length), answer: made.join(' ') });
    if (!ok) window.setTimeout(() => setPicked([]), 1200);
  };
  return (
    <div className="space-y-5">
      <div className="flex min-h-24 flex-wrap justify-center gap-2" aria-live="polite">
        {answer.map((_, n) => (
          <button key={n} disabled={done} onClick={() => setPicked(picked.slice(0, n))} className="min-h-16 min-w-16 rounded-2xl border-2 border-dashed border-amber-400 bg-amber-50 px-3 text-3xl font-black text-slate-900">{picked[n] !== undefined ? order[picked[n]!] : ''}</button>
        ))}
      </div>
      <div className="flex flex-wrap justify-center gap-3">
        {order.map((t, i) => <button key={i} disabled={done || picked.includes(i) || picked.length >= answer.length} onClick={() => add(i)} className={`${Big} ${answer.length > 5 ? '!min-h-14 text-xl' : 'text-4xl'}`}>{t}</button>)}
      </div>
    </div>
  );
}

function Checklist({ items, done, onAttempt }: { items: string[]; done: boolean; onAttempt: (a: Attempt) => void }) {
  const [on, setOn] = useState<boolean[]>(items.map(() => false));
  return (
    <ul className="mx-auto max-w-lg space-y-3">
      {items.map((t, i) => (
        <li key={t}><button aria-pressed={on[i]} disabled={done} className={`flex w-full items-center gap-4 rounded-3xl border-4 p-4 text-left text-2xl font-black ${on[i] ? 'border-emerald-600 bg-emerald-100' : 'border-slate-200 bg-white'}`}
          onClick={() => {
            const next = on.map((v, n) => (n === i ? !v : v));
            setOn(next);
            if (next.every(Boolean)) onAttempt({ ok: true, score: 100, answer: 'CHECKLIST' });
          }}><span aria-hidden className="text-4xl">{on[i] ? '✓' : '○'}</span>{t}</button></li>
      ))}
    </ul>
  );
}

function Count({ n, item, done, onAttempt }: { n: number; item: string; done: boolean; onAttempt: (a: Attempt) => void }) {
  const [touched, setTouched] = useState<number[]>([]);
  return (
    <div className="space-y-5 text-center">
      {/* Disociación: cada objeto se toca una sola vez y recibe su número. */}
      <div className="flex flex-wrap justify-center gap-3">
        {Array.from({ length: n }, (_, i) => {
          const k = touched.indexOf(i);
          return <button key={i} aria-label={`objeto ${i + 1}`} disabled={k >= 0} onClick={() => setTouched([...touched, i])} className={`grid size-20 place-items-center rounded-2xl border-4 text-4xl font-black ${k >= 0 ? 'border-emerald-600 bg-emerald-100' : 'border-slate-200 bg-white text-teal-600'}`}>{k >= 0 ? k + 1 : item}</button>;
        })}
      </div>
      {touched.length === n && (
        <>
          <p className="text-2xl font-black">¿CUÁNTOS HAY?</p>
          <Choice big done={done} answer={String(n)} options={[String(n), String(n + 1), String(n > 1 ? n - 1 : n + 2)]} onAttempt={onAttempt} />
        </>
      )}
    </div>
  );
}

function Shop({ product, price, done, onAttempt }: { product: string; price: number; done: boolean; onAttempt: (a: Attempt) => void }) {
  const [paid, setPaid] = useState<number[]>([]);
  const total = paid.reduce((a, b) => a + b, 0);
  return (
    <div className="space-y-4 text-center">
      <p className="text-4xl font-black">{product}: $ {price}</p>
      <div className="flex flex-wrap justify-center gap-3">
        {BILLS.map((b) => <button key={b} disabled={done} onClick={() => setPaid([...paid, b])} className={`${Big} !border-teal-600 !bg-teal-50 text-3xl`}>$ {b}</button>)}
      </div>
      <p className="text-3xl font-black" aria-live="polite">PUSISTE: $ {total}</p>
      <div className="flex justify-center gap-3">
        <button className="btn-soft text-lg" disabled={done} onClick={() => setPaid([])}>OTRA VEZ</button>
        <button className="btn-primary text-lg" disabled={done || !total} onClick={() => onAttempt({ ok: total === price, score: total === price ? 100 : 0, answer: String(total) })}>PAGAR</button>
      </div>
    </div>
  );
}

export function ExerciseView({ content: c, done, onAttempt }: { content: Resolved; done: boolean; onAttempt: (a: Attempt) => void }) {
  switch (c.kind) {
    case 'choice': return <>{c.display && <p className="text-center text-7xl font-black tracking-widest">{c.display}</p>}<Choice {...c} done={done} onAttempt={onAttempt} /></>;
    case 'build': return <>{c.display && <p className="text-center text-6xl font-black tracking-widest">{c.display}</p>}<Build {...c} done={done} onAttempt={onAttempt} /></>;
    case 'checklist': return <Checklist {...c} done={done} onAttempt={onAttempt} />;
    case 'count': return <Count {...c} done={done} onAttempt={onAttempt} />;
    case 'shop': return <Shop {...c} done={done} onAttempt={onAttempt} />;
    case 'trace': {
      const g = glyphById(c.glyph);
      return g ? <TracingCanvas glyph={g} onResult={(r) => onAttempt({ ok: r.ok, score: r.score, answer: r.issue ?? 'OK' })} /> : null;
    }
    case 'mouth': return (
      <div className="space-y-4 text-center">
        <p className="text-3xl font-black">{c.how}</p>
        <button className="btn-primary text-xl" disabled={done} onClick={() => onAttempt({ ok: true, score: 100, answer: 'REPITIÓ' })}>LO HICE</button>
      </div>
    );
    case 'calendar': return null; // resolveContent ya lo convirtió
  }
}
