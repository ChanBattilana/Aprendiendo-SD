import { useEffect, useRef, useState, type PointerEvent } from 'react';
import type { Glyph, Point, Stroke } from '../../data/glyphs';
import { resample, validateTrace, type TraceResult } from './validator';

const SIZE = 600;
const K = SIZE / 100;

export function TracingCanvas({ glyph, onResult }: { glyph: Glyph; onResult: (r: TraceResult) => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const strokes = useRef<Stroke[]>([]);
  const pointer = useRef<number | null>(null);
  const timer = useRef(0);
  const [result, setResult] = useState<TraceResult | null>(null);

  const path = (c: CanvasRenderingContext2D, s: Stroke, color: string, width: number, dash: number[] = []) => {
    if (!s.length) return;
    c.beginPath();
    s.forEach((p, i) => (i ? c.lineTo(p.x * K, p.y * K) : c.moveTo(p.x * K, p.y * K)));
    if (s.length === 1) c.lineTo(s[0]!.x * K + 0.1, s[0]!.y * K);
    c.strokeStyle = color; c.lineWidth = width; c.lineCap = 'round'; c.lineJoin = 'round'; c.setLineDash(dash); c.stroke(); c.setLineDash([]);
  };

  const draw = (res: TraceResult | null = result, model?: number) => {
    const c = ref.current?.getContext('2d');
    if (!c) return;
    c.clearRect(0, 0, SIZE, SIZE);
    glyph.strokes.forEach((s) => path(c, s, '#e2e8f0', 50));
    glyph.strokes.forEach((s) => path(c, s, '#64748b', 3, [10, 12]));
    if (res) res.guide.forEach((g, i) => {
      const n = res.reached[i]!;
      if (n < g.length) path(c, g.slice(Math.max(0, n - 1)), '#fbbf24', 22);
      if (n > 1) path(c, g.slice(0, n), '#16a34a', 22);
    });
    strokes.current.forEach((s) => path(c, s, '#3730a3', 10));
    if (model !== undefined) {
      let left = model;
      glyph.strokes.forEach((s) => { const r = resample(s, 1); path(c, r.slice(0, Math.max(0, left)), '#db2777', 20); left -= r.length; });
    }
    // Puntos de inicio numerados y flecha de sentido.
    glyph.strokes.forEach((s, i) => {
      const r = resample(s), a = r[0]!, b = r[Math.min(6, r.length - 1)]!;
      const ang = Math.atan2(b.y - a.y, b.x - a.x);
      const tip: Point = { x: a.x + Math.cos(ang) * 11, y: a.y + Math.sin(ang) * 11 };
      path(c, [a, tip], '#0f766e', 6);
      path(c, [{ x: tip.x - Math.cos(ang - 0.6) * 4, y: tip.y - Math.sin(ang - 0.6) * 4 }, tip, { x: tip.x - Math.cos(ang + 0.6) * 4, y: tip.y - Math.sin(ang + 0.6) * 4 }], '#0f766e', 6);
      c.beginPath(); c.arc(a.x * K, a.y * K, 20, 0, Math.PI * 2); c.fillStyle = '#0f766e'; c.fill();
      c.fillStyle = 'white'; c.font = 'bold 24px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(i + 1), a.x * K, a.y * K);
    });
  };

  const clear = () => { cancelAnimationFrame(timer.current); strokes.current = []; setResult(null); draw(null); };
  useEffect(() => { clear(); return () => cancelAnimationFrame(timer.current); /* eslint-disable-next-line */ }, [glyph.id]);

  const at = (e: PointerEvent): Point => {
    const r = ref.current!.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 };
  };
  const down = (e: PointerEvent) => {
    if (pointer.current !== null || result?.ok) return;
    cancelAnimationFrame(timer.current);
    pointer.current = e.pointerId;
    ref.current!.setPointerCapture(e.pointerId);
    strokes.current.push([at(e)]);
    setResult(null); draw(null);
  };
  const move = (e: PointerEvent) => {
    if (e.pointerId !== pointer.current) return;
    strokes.current[strokes.current.length - 1]!.push(at(e));
    draw(null);
  };
  const up = (e: PointerEvent) => { if (e.pointerId === pointer.current) pointer.current = null; };

  const check = () => {
    if (!strokes.current.length) return;
    const r = validateTrace(glyph.strokes, strokes.current);
    setResult(r); draw(r); onResult(r);
  };
  const showModel = () => {
    cancelAnimationFrame(timer.current);
    strokes.current = []; setResult(null);
    const total = glyph.strokes.reduce((t, s) => t + resample(s, 1).length, 0);
    let i = 0;
    const tick = () => { draw(null, (i += 2)); if (i < total + 30) timer.current = requestAnimationFrame(tick); else draw(null); };
    tick();
  };

  return (
    <div className="flex flex-col items-center gap-3">
      <canvas ref={ref} width={SIZE} height={SIZE} role="img" aria-label={`Trazar ${glyph.label}`}
        className="aspect-square w-full max-w-md touch-none select-none rounded-3xl border-4 border-indigo-200 bg-white"
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} />
      {result && <p role="status" className={`rounded-2xl px-4 py-2 text-2xl font-black ${result.ok ? 'bg-emerald-100 text-emerald-900' : 'bg-amber-100 text-amber-900'}`}>{result.message}</p>}
      <div className="flex flex-wrap justify-center gap-3">
        <button className="btn-soft text-lg" onClick={clear}>OTRA VEZ</button>
        <button className="btn-soft text-lg" onClick={showModel}>VER MODELO</button>
        {!result?.ok && <button className="btn-primary text-lg" onClick={check}>LISTO</button>}
      </div>
    </div>
  );
}
