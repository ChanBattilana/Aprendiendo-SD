// Validación geométrica: el avance sobre la guía debe ser secuencial (inicio, sentido y orden).
import type { Point, Stroke } from '../../data/glyphs';

export type TraceConfig = {
  tolerance: number; // distancia máxima a la guía (unidades de 100x100)
  startTolerance: number;
  minCoverage: number; // por trazo
  minLengthRatio: number;
  maxLengthRatio: number;
  maxOffRoute: number; // fracción del largo dibujado fuera de la guía
};
/**
 * Parámetros de tolerancia para calibrar el trazado en tablet táctil (espacio normalizado 100×100).
 * - tolerance: distancia máxima a la guía para considerar un punto válido (subir en dedos grandes, ej. 11-12).
 * - startTolerance: radio permitido alrededor del punto inicial del trazo.
 * - minCoverage: fracción mínima de la guía que debe cubrirse por trazo (0..1).
 * - minLengthRatio / maxLengthRatio: largo mínimo/máximo permitido respecto al largo de la guía.
 * - maxOffRoute: fracción máxima del recorrido dibujado fuera de `tolerance`.
 */
export const DEFAULT_TRACE: TraceConfig = {
  tolerance: 9,
  startTolerance: 13,
  minCoverage: 0.9,
  minLengthRatio: 0.7,
  maxLengthRatio: 1.9,
  maxOffRoute: 0.22,
};
export type TraceIssue = 'EMPTY' | 'START' | 'ORDER' | 'CHAOTIC' | 'SHORT' | 'INCOMPLETE';
export type TraceResult = {
  ok: boolean;
  issue: TraceIssue | null;
  message: string;
  coverage: number; // 0..1
  score: number; // 0..100
  guide: Stroke[]; // guía remuestreada
  reached: number[]; // puntos cubiertos por trazo
};

const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
export const strokeLength = (s: Stroke) => s.reduce((t, p, i) => (i ? t + dist(s[i - 1]!, p) : 0), 0);

export function resample(s: Stroke, step = 2): Stroke {
  if (s.length < 2) return [...s];
  const out: Stroke = [s[0]!];
  for (let i = 1; i < s.length; i++) {
    const a = s[i - 1]!, b = s[i]!;
    const n = Math.ceil(dist(a, b) / step);
    for (let k = 1; k <= n; k++) out.push({ x: a.x + ((b.x - a.x) * k) / n, y: a.y + ((b.y - a.y) * k) / n });
  }
  return out;
}

// Promedio móvil: el temblor no debe contar como recorrido extra. Conserva los extremos.
const smooth = (s: Stroke): Stroke =>
  s.map((p, i) => {
    const a = s[i - 1], b = s[i + 1];
    return a && b ? { x: (a.x + p.x + b.x) / 3, y: (a.y + p.y + b.y) / 3 } : p;
  });

const MESSAGES: Record<TraceIssue, string> = {
  EMPTY: 'DIBUJÁ CON EL DEDO',
  START: 'EMPEZÁ DESDE EL PUNTO',
  ORDER: 'SEGUÍ EL ORDEN DE LOS NÚMEROS',
  CHAOTIC: 'SEGUÍ EL CAMINO DESPACIO',
  SHORT: 'HACÉ EL TRAZO MÁS LARGO',
  INCOMPLETE: 'FALTA COMPLETAR EL FINAL',
};
const LOOKAHEAD = 4; // puntos de guía que se pueden adelantar (≈8 unidades)

export function validateTrace(glyph: Stroke[], drawn: Stroke[], cfg: TraceConfig = DEFAULT_TRACE): TraceResult {
  const guide = glyph.map((s) => resample(s));
  const user = drawn.filter((s) => s.length > 0).map((s) => smooth(smooth(resample(s))));
  const reached = guide.map(() => 0);
  const done = (i: number) => reached[i]! >= Math.ceil(guide[i]!.length * cfg.minCoverage);

  let current = 0;
  let wrongStroke = false;
  for (const stroke of user) {
    for (const p of stroke) {
      // Pasar al trazo siguiente solo si el actual está completo y se toca su inicio.
      if (current < guide.length - 1 && done(current) && dist(p, guide[current + 1]![0]!) <= cfg.startTolerance
          && (reached[current] === guide[current]!.length || p === stroke[0])) current++;
      const path = guide[current]!;
      const from = reached[current]!;
      if (from === 0) {
        if (dist(p, path[0]!) <= cfg.startTolerance) reached[current] = 1;
        else if (p === stroke[0] && guide.some((s, i) => i > current && dist(p, s[0]!) <= cfg.startTolerance)) wrongStroke = true;
        continue;
      }
      for (let j = Math.min(path.length - 1, from + LOOKAHEAD - 1); j >= from; j--) {
        if (dist(p, path[j]!) <= cfg.tolerance) { reached[current] = j + 1; break; }
      }
    }
  }

  const all = guide.flat();
  let userLen = 0;
  let offLen = 0;
  for (const s of user) {
    for (let i = 1; i < s.length; i++) {
      const seg = dist(s[i - 1]!, s[i]!);
      userLen += seg;
      if (all.every((q) => dist(q, s[i]!) > cfg.tolerance)) offLen += seg;
    }
  }
  const guideLen = guide.reduce((t, s) => t + strokeLength(s), 0);
  const coverage = reached.reduce((a, b) => a + b, 0) / all.length;
  const offRatio = userLen ? offLen / userLen : 0;
  const first = user[0]?.[0];

  let issue: TraceIssue | null = null;
  if (!first) issue = 'EMPTY';
  else if (dist(first, guide[0]![0]!) > cfg.startTolerance) issue = 'START';
  else if (offRatio > cfg.maxOffRoute || userLen > guideLen * cfg.maxLengthRatio) issue = 'CHAOTIC';
  else if (!guide.every((_, i) => done(i))) {
    if (wrongStroke) issue = 'ORDER';
    else issue = userLen < guideLen * cfg.minLengthRatio && coverage < 0.5 ? 'SHORT' : 'INCOMPLETE';
  } else if (userLen < guideLen * cfg.minLengthRatio) issue = 'SHORT';

  const score = Math.max(0, Math.min(100, Math.round(coverage * 100 * (1 - offRatio))));
  return { ok: issue === null, issue, message: issue ? MESSAGES[issue] : 'MUY BIEN', coverage, score, guide, reached };
}
