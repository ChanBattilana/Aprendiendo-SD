import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { Page, useLoad } from '../components/ui';
import { VOWELS, WORDS } from '../data/exercisesCatalog';
import { GLYPHS, type Glyph } from '../data/glyphs';
import { getStudent } from '../lib/data';

const KINDS = { vocales: 'Vocales', letras: 'Letras', numeros: 'Números', trazos: 'Trazos', silabas: 'Sílabas', palabras: 'Palabras' };
type Kind = keyof typeof KINDS;

function glyphsFor(k: Kind): Glyph[] {
  if (k === 'vocales') return GLYPHS.filter((g) => (VOWELS as readonly string[]).includes(g.id));
  if (k === 'numeros') return GLYPHS.filter((g) => /^\d$/.test(g.id));
  if (k === 'letras') return GLYPHS.filter((g) => /^[A-Z]$/.test(g.id));
  if (k === 'trazos') return GLYPHS.filter((g) => g.id.length > 1);
  return [];
}

const Model = ({ g, guide }: { g: Glyph; guide: boolean }) => (
  <svg viewBox="0 0 100 100" className="aspect-square w-full border border-slate-300">
    {g.strokes.map((s, i) => (
      <polyline key={i} points={s.map((p) => `${p.x},${p.y}`).join(' ')} fill="none" stroke={guide ? '#94a3b8' : '#111'} strokeWidth={guide ? 1.5 : 5} strokeDasharray={guide ? '3 3' : undefined} strokeLinecap="round" />
    ))}
    {g.strokes.map((s, i) => <circle key={i} cx={s[0]!.x} cy={s[0]!.y} r={3} fill="#111" />)}
  </svg>
);

export function Printables() {
  const { id = '' } = useParams();
  const { data: student } = useLoad(() => getStudent(id), [id]);
  const [kind, setKind] = useState<Kind>('vocales');
  const texts = kind === 'silabas' ? (student?.enabled_consonants ?? []).flatMap((c) => VOWELS.map((v) => c + v)) : kind === 'palabras' ? WORDS : [];
  return (
    <Page title="Fichas para imprimir" back={`/seguimiento/${id}`}>
      <div className="no-print mb-4 flex flex-wrap gap-2">
        {(Object.keys(KINDS) as Kind[]).map((k) => <button key={k} className={k === kind ? 'btn-primary' : 'btn-soft'} onClick={() => setKind(k)}>{KINDS[k]}</button>)}
        <button className="btn-primary ml-auto" onClick={() => window.print()}>Imprimir</button>
      </div>
      <div className="bg-white p-2 uppercase">
        <p className="mb-4 text-lg font-bold">NOMBRE: {student?.display_name ?? '__________'} · FECHA: ________</p>
        {glyphsFor(kind).map((g) => (
          <div key={g.id} className="sheet-row mb-3 grid grid-cols-5 gap-2"><Model g={g} guide={false} />{[1, 2, 3].map((n) => <Model key={n} g={g} guide />)}<div className="border border-slate-300" /></div>
        ))}
        {texts.map((t) => (
          <div key={t} className="sheet-row mb-4 flex items-end gap-6 border-b-2 border-slate-300 pb-1 text-5xl font-black tracking-widest">
            <span>{t}</span><span className="text-transparent [-webkit-text-stroke:1px_#64748b]">{t}</span>
          </div>
        ))}
      </div>
    </Page>
  );
}
