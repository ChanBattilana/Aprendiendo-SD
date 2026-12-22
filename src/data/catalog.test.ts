import { describe, expect, it } from 'vitest';
import { EXERCISES, MODULES, available, unlockedExercises } from './exercisesCatalog';
import { resolveCalendar } from '../lib/calendar';

const none = { consonants: ['M', 'P'], photos: new Set<string>(), done: new Set<string>() };

describe('catálogo', () => {
  it('ids únicos', () => expect(new Set(EXERCISES.map((e) => e.id)).size).toBe(EXERCISES.length));
  it('al menos 60 ejercicios sin cargar fotos', () =>
    expect(MODULES.flatMap((m) => available(m.key, none)).length).toBeGreaterThanOrEqual(60));
  it('opciones correctas y sin repetir', () => {
    for (let d = 1; d <= 400; d++) {
      const now = new Date(2026, 0, d);
      for (const e of EXERCISES) {
        const c = e.content.kind === 'calendar' ? resolveCalendar(e.content.cal, e.content.offset, now) : e.content;
        if (c.kind !== 'choice') continue;
        expect(c.options, e.id).toContain(c.answer);
        expect(new Set(c.options).size, e.id).toBe(c.options.length);
      }
    }
  });
  it('AYER solo después de HOY y MAÑANA', () => {
    const before = new Set(EXERCISES.filter((e) => e.module === 'calendar' && e.step < 3).map((e) => e.id));
    let open = unlockedExercises('calendar', { ...none, done: before });
    expect(open.has('cal-tomorrow-1')).toBe(true);
    expect(open.has('cal-yesterday-1')).toBe(false);
    ['cal-today-1', 'cal-today-2', 'cal-tomorrow-1', 'cal-tomorrow-2'].forEach((i) => before.add(i));
    open = unlockedExercises('calendar', { ...none, done: before });
    expect(open.has('cal-yesterday-1')).toBe(true);
    expect(open.has('cal-tomorrow-number-1')).toBe(false);
  });
  it('"antes" solo tras "después"', () => expect(unlockedExercises('math', none).has('num-antes-2')).toBe(false));
  it('fin de año: mañana del 31/12 es 1', () => {
    const c = resolveCalendar('tomorrow-number', 0, new Date(2026, 11, 31));
    expect(c.kind === 'choice' && c.answer).toBe('1');
  });
});
