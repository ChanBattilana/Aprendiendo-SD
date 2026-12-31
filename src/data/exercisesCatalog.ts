import { GLYPHS } from './glyphs';

export type ModuleKey = 'posture' | 'calendar' | 'vowels' | 'syllables' | 'articulemes' | 'emotions' | 'words' | 'tracing' | 'math';
export type Phase = 0 | 1 | 2 | 3;

export const MODULES: { key: ModuleKey; phase: Phase; title: string; icon: string; color: string }[] = [
  { key: 'posture', phase: 0, title: 'MI POSTURA', icon: '1', color: 'emerald' },
  { key: 'calendar', phase: 1, title: 'MI SEMANA', icon: '2', color: 'sky' },
  { key: 'vowels', phase: 2, title: 'VOCALES', icon: 'A', color: 'rose' },
  { key: 'syllables', phase: 2, title: 'SÍLABAS', icon: 'MA', color: 'violet' },
  { key: 'articulemes', phase: 2, title: 'MI BOCA', icon: 'O', color: 'pink' },
  { key: 'emotions', phase: 2, title: 'EMOCIONES', icon: '♥', color: 'amber' },
  { key: 'words', phase: 2, title: 'PALABRAS', icon: 'PAN', color: 'orange' },
  { key: 'tracing', phase: 2, title: 'TRAZADO', icon: '✎', color: 'indigo' },
  { key: 'math', phase: 3, title: 'NÚMEROS', icon: '123', color: 'teal' },
];

export const CONSONANTS = ['M', 'P', 'T', 'N', 'R', 'L', 'S'] as const;
export const VOWELS = ['A', 'E', 'I', 'O', 'U'] as const;

export type CalendarKind =
  | 'order-week' | 'school' | 'event' | 'next-day' | 'prev-day'
  | 'today' | 'tomorrow' | 'yesterday' | 'tomorrow-number' | 'yesterday-number';
export type PhotoRef = { category: 'word' | 'emotion' | 'articuleme'; label: string };

export type Content =
  | { kind: 'choice'; options: string[]; answer: string; big?: boolean; display?: string }
  | { kind: 'build'; tiles: string[]; answer: string[]; display?: string }
  | { kind: 'trace'; glyph: string }
  | { kind: 'checklist'; items: string[] }
  | { kind: 'count'; n: number; item: string }
  | { kind: 'shop'; product: string; price: number }
  | { kind: 'mouth'; how: string }
  | { kind: 'calendar'; cal: CalendarKind; offset: number };

export type Exercise = {
  id: string; // step_key: no cambiar una vez que haya progreso guardado
  module: ModuleKey;
  step: number; // orden dentro del módulo: se avanza de a un paso
  stepTitle: string;
  prompt: string;
  speak: string;
  consonant?: string;
  photo?: PhotoRef;
  requiresPhoto?: boolean;
  content: Content;
};

const list: Exercise[] = [];
const add = (e: Exercise) => list.push(e);

// ---- Fase 0 ----
[
  ['pies', 'PIES APOYADOS EN EL PISO'],
  ['espalda', 'ESPALDA DERECHA'],
  ['manos', 'DOS MANOS EN LA MESA'],
].forEach(([k, t]) => add({ id: `pos-${k}`, module: 'posture', step: 1, stepTitle: 'ME SIENTO BIEN', prompt: t!, speak: t!,
  content: { kind: 'checklist', items: [t!] } }));
add({ id: 'pos-completa', module: 'posture', step: 2, stepTitle: 'LISTO PARA APRENDER', prompt: 'REVISÁ TU POSTURA', speak: 'Revisá tu postura',
  content: { kind: 'checklist', items: ['PIES APOYADOS', 'ESPALDA DERECHA', 'DOS MANOS EN LA MESA'] } });
[
  ['lavado', 'ANTES DE EMPEZAR', ['ME LAVO LAS MANOS', 'ME SECO LAS MANOS']],
  ['mesa', 'PREPARO MI MESA', ['SACO LO QUE NO USO', 'PONGO MI HOJA DERECHA', 'AGARRO EL LÁPIZ CON TRES DEDOS']],
  ['orden', 'AL TERMINAR', ['GUARDO EL LÁPIZ', 'ACOMODO LA SILLA']],
  ['rutina_diaria', 'RUTINA DIARIA', ['ME LAVO LAS MANOS ANTES DE COMER', 'ME CEPILLO LOS DIENTES', 'GUARDO MIS ÚTILES EN LA MOCHILA']],
  ['higiene', 'OBJETOS DE HIGIENE', ['CEPILLO DE DIENTES', 'JABÓN', 'TOALLA', 'PEINE']],
].forEach(([k, t, items]) => add({ id: `pos-${k as string}`, module: 'posture', step: 3, stepTitle: 'MIS HÁBITOS Y AUTONOMÍA', prompt: t as string, speak: t as string,
  content: { kind: 'checklist', items: items as string[] } }));

// ---- Fase 1: 4 pasos estrictos ----
const cal = (step: number, stepTitle: string, k: CalendarKind, n: number, prompt: string) => {
  for (let i = 0; i < n; i++) add({ id: `cal-${k}-${i + 1}`, module: 'calendar', step, stepTitle, prompt, speak: prompt,
    content: { kind: 'calendar', cal: k, offset: i } });
};
cal(1, '1. DÍAS DE LA SEMANA', 'order-week', 1, 'ORDENÁ LA SEMANA');
cal(1, '1. DÍAS DE LA SEMANA', 'school', 4, '¿HAY ESCUELA O ES FIN DE SEMANA?');
cal(1, '1. DÍAS DE LA SEMANA', 'event', 3, '¿QUÉ PASA DESPUÉS?');
cal(2, '2. QUÉ DÍA VIENE ANTES Y DESPUÉS', 'next-day', 3, '¿QUÉ DÍA VIENE DESPUÉS?');
cal(2, '2. QUÉ DÍA VIENE ANTES Y DESPUÉS', 'prev-day', 3, '¿QUÉ DÍA VIENE ANTES?');
// Paso 3: hoy, mañana y recién después ayer (ver unlockedExercises).
cal(3, '3. HOY, MAÑANA Y AYER', 'today', 2, '¿QUÉ DÍA ES HOY?');
cal(3, '3. HOY, MAÑANA Y AYER', 'tomorrow', 2, '¿QUÉ DÍA ES MAÑANA?');
cal(3, '3. HOY, MAÑANA Y AYER', 'yesterday', 2, '¿QUÉ DÍA FUE AYER?');
cal(4, '4. AYER Y MAÑANA CON NÚMERO', 'tomorrow-number', 2, '¿QUÉ NÚMERO ES MAÑANA?');
cal(4, '4. AYER Y MAÑANA CON NÚMERO', 'yesterday-number', 2, '¿QUÉ NÚMERO FUE AYER?');

// ---- Fase 2: vocales ----
VOWELS.forEach((v, i) => {
  const others = VOWELS.filter((x) => x !== v);
  add({ id: `voc-ver-${v}`, module: 'vowels', step: 1, stepTitle: 'MIRÁ Y ELEGÍ', prompt: `BUSCÁ LA ${v}`, speak: `Buscá: ${v}`,
    content: { kind: 'choice', display: v, options: [v, others[i % 4]!, others[(i + 1) % 4]!], answer: v, big: true } });
  add({ id: `voc-oir-${v}`, module: 'vowels', step: 2, stepTitle: 'ESCUCHÁ Y ELEGÍ', prompt: 'ESCUCHÁ Y TOCÁ', speak: v,
    content: { kind: 'choice', options: [v, others[(i + 2) % 4]!, others[(i + 3) % 4]!], answer: v, big: true } });
});
(['U', 'E', 'A'] as const).forEach((v) => add({ id: `voc-uea-${v}`, module: 'vowels', step: 3, stepTitle: 'U / E / A', prompt: `TOCÁ LA ${v}`, speak: `Tocá: ${v}`,
  content: { kind: 'choice', options: ['U', 'E', 'A'], answer: v, big: true } }));

// ---- Fase 2: sílabas ----
CONSONANTS.forEach((c) => VOWELS.forEach((v, i) => add({
  id: `sil-${c}${v}`, module: 'syllables', step: 1, stepTitle: 'ARMÁ LA SÍLABA', prompt: 'ARMÁ LA SÍLABA', speak: `${c}${v}`.toLowerCase(), consonant: c,
  content: { kind: 'build', answer: [c, v], tiles: [c, v, VOWELS[(i + 2) % 5]!] },
})));

// ---- Fase 2: articulemas y emociones ----
const MOUTHS: [string, string][] = [
  ['A', 'ABRÍ GRANDE LA BOCA'], ['E', 'BOCA ESTIRADA, UN POCO ABIERTA'], ['I', 'SONREÍ, DIENTES CERCA'],
  ['O', 'LABIOS REDONDOS'], ['U', 'LABIOS HACIA ADELANTE'], ['MA', 'JUNTÁ LOS LABIOS Y ABRÍ'], ['PA', 'JUNTÁ LOS LABIOS Y SOLTÁ EL AIRE'],
];
MOUTHS.forEach(([l, how]) => add({ id: `art-${l}`, module: 'articulemes', step: 1, stepTitle: 'HACÉ COMO YO', prompt: 'MIRÁ LA BOCA Y REPETÍ', speak: l.toLowerCase(),
  photo: { category: 'articuleme', label: l }, content: { kind: 'mouth', how } }));
const EMOTIONS = ['FELIZ', 'TRISTE', 'ENOJADO', 'SORPRENDIDO', 'TRANQUILO', 'CANSADO'];
EMOTIONS.forEach((e, i) => add({ id: `emo-${e}`, module: 'emotions', step: 1, stepTitle: '¿CÓMO SE SIENTE?', prompt: '¿CÓMO SE SIENTE?', speak: '¿Cómo se siente?',
  photo: { category: 'emotion', label: e }, requiresPhoto: true,
  content: { kind: 'choice', options: [e, EMOTIONS[(i + 1) % 6]!, EMOTIONS[(i + 3) % 6]!], answer: e } }));

// ---- Fase 2: palabras ----
export const WORDS = ['PAN', 'LECHE', 'MAMÁ', 'PAPÁ', 'AGUA', 'MESA', 'SOL', 'PIE', 'MANO', 'PATO', 'CAMA', 'CASA'];
WORDS.forEach((w, i) => {
  const photo: PhotoRef = { category: 'word', label: w };
  add({ id: `pal-foto-${w}`, module: 'words', step: 1, stepTitle: 'FOTO Y PALABRA', prompt: '¿QUÉ PALABRA ES?', speak: w.toLowerCase(), photo, requiresPhoto: true,
    content: { kind: 'choice', options: [w, WORDS[(i + 4) % 12]!, WORDS[(i + 7) % 12]!], answer: w } });
  const first = w[0]!;
  const alt = ['M', 'P', 'A', 'L', 'S', 'C'].filter((x) => x !== first);
  add({ id: `pal-inicial-${w}`, module: 'words', step: 2, stepTitle: 'LA PRIMERA LETRA', prompt: '¿QUÉ LETRA FALTA?', speak: w.toLowerCase(), photo,
    content: { kind: 'choice', display: `_${w.slice(1)}`, options: [first, alt[i % alt.length]!, alt[(i + 2) % alt.length]!], answer: first, big: true } });
  add({ id: `pal-armar-${w}`, module: 'words', step: 3, stepTitle: 'ARMÁ LA PALABRA', prompt: 'ARMÁ LA PALABRA', speak: w.toLowerCase(), photo,
    content: { kind: 'build', display: w, answer: [...w], tiles: [...w] } });
});

// ---- Fase 2: trazado y atención ----
GLYPHS.forEach((g) => {
  const isNum = /\d/.test(g.id);
  const isLetter = g.id.length === 1 && !isNum;
  const step = isNum ? 3 : isLetter ? 2 : 1;
  add({ id: `tra-${g.id}`, module: 'tracing', step, stepTitle: ['TRAZOS', 'LETRAS', 'NÚMEROS'][step - 1]!,
    prompt: `TRAZÁ: ${g.label}`, speak: `Trazá ${g.spoken.toLowerCase()}`, content: { kind: 'trace', glyph: g.id } });
});
[
  ['circulo', 'CÍRCULO', '●', ['●', '■', '▲']],
  ['cuadrado', 'CUADRADO', '■', ['■', '●', '★']],
  ['triangulo', 'TRIÁNGULO', '▲', ['▲', '■', '●']],
  ['estrella', 'ESTRELLA', '★', ['★', '●', '▲']],
].forEach(([k, label, ans, opts]) => add({
  id: `ate-forma-${k as string}`, module: 'tracing', step: 4, stepTitle: 'ATENCIÓN · ENCUENTRA EL IGUAL',
  prompt: `TOCÁ EL ${label as string}`, speak: `Tocá el ${(label as string).toLowerCase()}`,
  content: { kind: 'choice', display: ans as string, options: opts as string[], answer: ans as string, big: true },
}));
add({
  id: 'ate-diferente-1', module: 'tracing', step: 5, stepTitle: 'ATENCIÓN · ¿CUÁL ES DIFERENTE?',
  prompt: 'TOCÁ LA FIGURA DIFERENTE', speak: 'Tocá la figura diferente',
  content: { kind: 'choice', options: ['●', '●', '★'], answer: '★', big: true },
});
add({
  id: 'ate-secuencia-1', module: 'tracing', step: 5, stepTitle: 'MEMORIA VISUAL · SECUENCIA',
  prompt: 'ARMÁ LA MISMA SECUENCIA', speak: 'Armá la misma secuencia',
  content: { kind: 'build', display: '● ▲', answer: ['●', '▲'], tiles: ['●', '▲', '■'] },
});

// ---- Fase 3: matemática funcional ----
for (let n = 1; n <= 10; n++) add({ id: `num-contar-${n}`, module: 'math', step: 1, stepTitle: 'CONTÁ', prompt: 'TOCÁ CADA UNO Y CONTÁ', speak: 'Tocá cada uno y contá',
  content: { kind: 'count', n, item: ['●', '■', '▲'][n % 3]! } });
const nums = (a: number) => [a, a + 2 > 10 ? a - 2 : a + 2, a - 1 < 1 ? a + 3 : a - 1].map(String);
[1, 2, 4, 5, 7, 9].forEach((n) => add({ id: `num-despues-${n}`, module: 'math', step: 2, stepTitle: '¿QUÉ VIENE DESPUÉS?', prompt: `¿QUÉ VIENE DESPUÉS DEL ${n}?`, speak: `¿Qué viene después del ${n}?`,
  content: { kind: 'choice', options: nums(n + 1), answer: String(n + 1), big: true } }));
[2, 3, 5, 6, 8, 10].forEach((n) => add({ id: `num-antes-${n}`, module: 'math', step: 3, stepTitle: '¿QUÉ ESTÁ ANTES?', prompt: `¿QUÉ ESTÁ ANTES DEL ${n}?`, speak: `¿Qué está antes del ${n}?`,
  content: { kind: 'choice', options: [String(n - 1), String(n === 10 ? 8 : n + 1), String(n)], answer: String(n - 1), big: true } }));
[['124', '142', '214'], ['60', '16', '66'], ['194', '149', '491'], ['15', '51', '5']].forEach(([a, b, c]) => add({
  id: `num-bondi-${a}`, module: 'math', step: 4, stepTitle: 'MI COLECTIVO', prompt: `TOMÁ EL COLECTIVO ${a}`, speak: `Tomá el colectivo ${a}`,
  content: { kind: 'choice', options: [a!, b!, c!], answer: a!, big: true } }));
[['350', '530', '305'], ['1200', '2100', '1020'], ['742', '724', '472'], ['48', '84', '408']].forEach(([a, b, c]) => add({
  id: `num-calle-${a}`, module: 'math', step: 5, stepTitle: 'LA ALTURA DE LA CALLE', prompt: `BUSCÁ LA PUERTA ${a}`, speak: `Buscá la puerta ${a}`,
  content: { kind: 'choice', options: [a!, b!, c!], answer: a!, big: true } }));
([['PAN', 500], ['LECHE', 1500], ['AGUA', 1000], ['MANZANA', 300], ['GALLETITAS', 1200], ['YOGUR', 800]] as const).forEach(([p, price]) => add({
  id: `num-compra-${p}`, module: 'math', step: 6, stepTitle: 'HAGO LAS COMPRAS', prompt: `PAGÁ: ${p}`, speak: `Pagá ${p.toLowerCase()}. Cuesta ${price} pesos`,
  content: { kind: 'shop', product: p, price } }));

export const EXERCISES: readonly Exercise[] = list;

export type Availability = { consonants: string[]; photos: Set<string>; done: Set<string> };
export const photoKey = (p: PhotoRef) => `${p.category}:${p.label}`;

export function available(module: ModuleKey, a: Availability): Exercise[] {
  return EXERCISES.filter((e) => e.module === module
    && (!e.consonant || a.consonants.includes(e.consonant))
    && (!e.requiresPhoto || (e.photo && a.photos.has(photoKey(e.photo)))));
}

/** Se habilita un paso cuando los anteriores están completos. En HOY/MAÑANA/AYER, AYER va último. */
export function unlockedExercises(module: ModuleKey, a: Availability): Set<string> {
  const items = available(module, a);
  const rank = (e: Exercise) =>
    e.content.kind === 'calendar' && e.content.cal === 'yesterday' ? e.step + 0.5 : e.step;
  const ranks = [...new Set(items.map(rank))].sort((x, y) => x - y);
  const open = new Set<string>();
  for (const r of ranks) {
    const group = items.filter((e) => rank(e) === r);
    group.forEach((e) => open.add(e.id));
    if (!group.every((e) => a.done.has(e.id))) break;
  }
  return open;
}
