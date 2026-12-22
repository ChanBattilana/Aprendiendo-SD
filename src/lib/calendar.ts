import type { CalendarKind, Content } from '../data/exercisesCatalog';

export const DAYS = ['DOMINGO', 'LUNES', 'MARTES', 'MIÉRCOLES', 'JUEVES', 'VIERNES', 'SÁBADO'];
export const WEEK = [...DAYS.slice(1), DAYS[0]!];
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const day = (d: Date) => DAYS[d.getDay()]!;
const three = (answer: string, ...others: string[]) => [...new Set([answer, ...others])].slice(0, 3);

const EVENTS: [string, string, string[]][] = [
  ['ME DESPIERTO. ¿QUÉ HAGO DESPUÉS?', 'DESAYUNO', ['CENO', 'ME DUERMO']],
  ['TERMINÉ DE COMER. ¿QUÉ HAGO DESPUÉS?', 'ME LAVO LOS DIENTES', ['ME DESPIERTO', 'DESAYUNO']],
  ['YA CENÉ. ¿QUÉ HAGO DESPUÉS?', 'ME VOY A DORMIR', ['ALMUERZO', 'VOY A LA ESCUELA']],
];

export type Resolved = Content & { prompt?: string; speak?: string };

/** Genera el contenido del día real. `offset` varía las preguntas. */
export function resolveCalendar(cal: CalendarKind, offset: number, now = new Date()): Resolved {
  const pick = (answer: Date, prompt: string): Resolved => ({
    kind: 'choice', prompt, speak: prompt, answer: day(answer),
    options: three(day(answer), day(addDays(answer, 2)), day(addDays(answer, -3))),
  });
  switch (cal) {
    case 'order-week':
      return { kind: 'build', answer: WEEK, tiles: WEEK };
    case 'school': {
      const name = ['LUNES', 'SÁBADO', 'JUEVES', 'DOMINGO'][offset % 4]!;
      const weekend = name === 'SÁBADO' || name === 'DOMINGO';
      const q = `${name}: ¿HAY ESCUELA O ES FIN DE SEMANA?`;
      return { kind: 'choice', prompt: q, speak: q, display: name, options: ['HAY ESCUELA', 'FIN DE SEMANA'], answer: weekend ? 'FIN DE SEMANA' : 'HAY ESCUELA' };
    }
    case 'event': {
      const [q, answer, others] = EVENTS[offset % EVENTS.length]!;
      return { kind: 'choice', prompt: q, speak: q, answer, options: [answer, ...others] };
    }
    case 'next-day':
    case 'prev-day': {
      const base = addDays(now, offset * 2);
      const next = cal === 'next-day';
      return pick(addDays(base, next ? 1 : -1), `¿QUÉ DÍA VIENE ${next ? 'DESPUÉS' : 'ANTES'} DEL ${day(base)}?`);
    }
    case 'today':
      return pick(now, offset ? '¿QUÉ DÍA ES HOY? MIRÁ EL CALENDARIO' : '¿QUÉ DÍA ES HOY?');
    case 'tomorrow':
      return pick(addDays(now, 1), `HOY ES ${day(now)}. ¿QUÉ DÍA ES MAÑANA?`);
    case 'yesterday':
      return pick(addDays(now, -1), `HOY ES ${day(now)}. ¿QUÉ DÍA FUE AYER?`);
    case 'tomorrow-number':
    case 'yesterday-number': {
      const t = cal === 'tomorrow-number';
      const d = addDays(now, t ? 1 : -1);
      const q = `HOY ES ${day(now)} ${now.getDate()}. ${t ? 'MAÑANA ES' : 'AYER FUE'} ${day(d)}… ¿QUÉ NÚMERO?`;
      return {
        kind: 'choice', prompt: q, speak: q, answer: String(d.getDate()), big: true,
        options: three(String(d.getDate()), String(now.getDate()), String(addDays(d, t ? 2 : -2).getDate())),
      };
    }
  }
}
