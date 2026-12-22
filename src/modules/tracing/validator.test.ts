import { describe, expect, it } from 'vitest';
import { GLYPHS, glyphById, type Point, type Stroke } from '../../data/glyphs';
import { resample, validateTrace } from './validator';

let seed = 1;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const jitter = (s: Stroke, r: number): Stroke => resample(s, 3).map((p) => ({ x: p.x + (rnd() - 0.5) * r, y: p.y + (rnd() - 0.5) * r }));
const A = glyphById('A')!.strokes;

describe.each(GLYPHS)('glifo $id', ({ strokes }) => {
  it('acepta el trazo correcto', () => expect(validateTrace(strokes, strokes).message).toBe('MUY BIEN'));
  it('acepta un trazo tembloroso', () => expect(validateTrace(strokes, strokes.map((s) => jitter(s, 6))).ok).toBe(true));
  it('acepta levantar el dedo y continuar', () => {
    const parts = strokes.flatMap((s) => { const r = resample(s); const m = Math.floor(r.length / 2); return [r.slice(0, m + 1), r.slice(m)]; });
    expect(validateTrace(strokes, parts).ok).toBe(true);
  });
  it('rechaza garabatos', () => {
    for (let n = 0; n < 40; n++) {
      const s: Stroke = Array.from({ length: 10 + n }, (): Point => ({ x: rnd() * 100, y: rnd() * 100 }));
      expect(validateTrace(strokes, [s]).ok).toBe(false);
    }
  });
  it('rechaza rellenar el lienzo en zigzag', () => {
    const s: Stroke = [];
    for (let y = 5, i = 0; y <= 95; y += 6, i++) s.push({ x: i % 2 ? 95 : 5, y }, { x: i % 2 ? 5 : 95, y });
    expect(validateTrace(strokes, [s]).ok).toBe(false);
  });
  it('rechaza la mitad', () => {
    const r = resample(strokes[0]!);
    expect(validateTrace(strokes, [r.slice(0, Math.floor(r.length / 2))]).ok).toBe(false);
  });
  it('rechaza el sentido inverso', () => expect(validateTrace(strokes, strokes.map((s) => [...s].reverse())).ok).toBe(strokes[0]!.length === 0));
});

describe('mensajes', () => {
  it('inicio', () => expect(validateTrace(A, [[...A[0]!].reverse()]).message).toBe('EMPEZÁ DESDE EL PUNTO'));
  it('falta el final', () => expect(validateTrace(A, [A[0]!, A[1]!]).message).toBe('FALTA COMPLETAR EL FINAL'));
  it('toque', () => expect(validateTrace(A, [[A[0]![0]!]]).ok).toBe(false));
  it('vacío', () => expect(validateTrace(A, []).issue).toBe('EMPTY'));
});
