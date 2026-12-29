import { photoKey } from './exercisesCatalog';

type DefaultAsset = {
  category: 'word' | 'emotion' | 'articuleme';
  label: string;
  url: string;
};

const card = (bg: string, border: string, body: string) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 280 220">
      <rect width="280" height="220" rx="28" fill="${bg}" stroke="${border}" stroke-width="6"/>
      ${body}
    </svg>`
  )}`;

/**
 * Ilustraciones claras y 100% inequívocas (cero ambigüedad cognitiva).
 * Las fotos reales subidas por la familia/psicopedagoga desde Seguimiento
 * siempre tienen prioridad sobre estos assets por defecto.
 */
const EMOTION_CARDS: Record<string, string> = {
  FELIZ: card(
    '#FEF9C3',
    '#EAB308',
    `<circle cx="140" cy="112" r="68" fill="#FDE047" stroke="#A16207" stroke-width="5"/>
     <ellipse cx="114" cy="96" rx="8" ry="10" fill="#1E293B"/>
     <ellipse cx="166" cy="96" rx="8" ry="10" fill="#1E293B"/>
     <circle cx="116" cy="93" r="3" fill="#FFFFFF"/>
     <circle cx="168" cy="93" r="3" fill="#FFFFFF"/>
     <ellipse cx="96" cy="116" rx="11" ry="6" fill="#FB923C" opacity="0.45"/>
     <ellipse cx="184" cy="116" rx="11" ry="6" fill="#FB923C" opacity="0.45"/>
     <path d="M104 122 Q140 162 176 122 Z" fill="#FFFFFF" stroke="#A16207" stroke-width="5" stroke-linejoin="round"/>`
  ),
  TRISTE: card(
    '#DBEAFE',
    '#3B82F6',
    `<circle cx="140" cy="112" r="68" fill="#93C5FD" stroke="#1D4ED8" stroke-width="5"/>
     <path d="M102 88 Q116 80 126 88" fill="none" stroke="#1E3A8A" stroke-width="5" stroke-linecap="round"/>
     <path d="M154 88 Q164 80 178 88" fill="none" stroke="#1E3A8A" stroke-width="5" stroke-linecap="round"/>
     <circle cx="114" cy="100" r="7" fill="#1E293B"/>
     <circle cx="166" cy="100" r="7" fill="#1E293B"/>
     <path d="M168 112 Q178 130 168 140 Q158 130 168 112 Z" fill="#2563EB"/>
     <path d="M108 146 Q140 118 172 146" fill="none" stroke="#1E3A8A" stroke-width="6" stroke-linecap="round"/>`
  ),
  ENOJADO: card(
    '#FEE2E2',
    '#EF4444',
    `<circle cx="140" cy="112" r="68" fill="#FCA5A5" stroke="#991B1B" stroke-width="5"/>
     <path d="M96 80 L126 94" stroke="#7F1D1D" stroke-width="7" stroke-linecap="round"/>
     <path d="M184 80 L154 94" stroke="#7F1D1D" stroke-width="7" stroke-linecap="round"/>
     <circle cx="114" cy="104" r="7" fill="#1E293B"/>
     <circle cx="166" cy="104" r="7" fill="#1E293B"/>
     <path d="M106 146 Q140 122 174 146" fill="none" stroke="#7F1D1D" stroke-width="7" stroke-linecap="round"/>`
  ),
  SORPRENDIDO: card(
    '#EDE9FE',
    '#8B5CF6',
    `<circle cx="140" cy="112" r="68" fill="#DDD6FE" stroke="#5B21B6" stroke-width="5"/>
     <path d="M102 74 Q114 64 126 74" fill="none" stroke="#4C1D95" stroke-width="5" stroke-linecap="round"/>
     <path d="M154 74 Q166 64 178 74" fill="none" stroke="#4C1D95" stroke-width="5" stroke-linecap="round"/>
     <circle cx="114" cy="96" r="10" fill="#FFFFFF" stroke="#1E293B" stroke-width="3"/>
     <circle cx="114" cy="96" r="5" fill="#1E293B"/>
     <circle cx="166" cy="96" r="10" fill="#FFFFFF" stroke="#1E293B" stroke-width="3"/>
     <circle cx="166" cy="96" r="5" fill="#1E293B"/>
     <ellipse cx="140" cy="138" rx="16" ry="22" fill="#4C1D95"/>`
  ),
  TRANQUILO: card(
    '#D1FAE5',
    '#10B981',
    `<circle cx="140" cy="112" r="68" fill="#6EE7B7" stroke="#047857" stroke-width="5"/>
     <path d="M102 98 Q114 90 126 98" fill="none" stroke="#064E3B" stroke-width="6" stroke-linecap="round"/>
     <path d="M154 98 Q166 90 178 98" fill="none" stroke="#064E3B" stroke-width="6" stroke-linecap="round"/>
     <ellipse cx="96" cy="116" rx="10" ry="5" fill="#34D399" opacity="0.6"/>
     <ellipse cx="184" cy="116" rx="10" ry="5" fill="#34D399" opacity="0.6"/>
     <path d="M114 130 Q140 144 166 130" fill="none" stroke="#064E3B" stroke-width="6" stroke-linecap="round"/>`
  ),
  CANSADO: card(
    '#E2E8F0',
    '#64748B',
    `<circle cx="140" cy="112" r="68" fill="#CBD5E1" stroke="#334155" stroke-width="5"/>
     <path d="M102 98 Q114 108 126 98" fill="none" stroke="#1E293B" stroke-width="6" stroke-linecap="round"/>
     <path d="M154 98 Q166 108 178 98" fill="none" stroke="#1E293B" stroke-width="6" stroke-linecap="round"/>
     <ellipse cx="140" cy="136" rx="12" ry="15" fill="#1E293B"/>
     <text x="196" y="64" font-family="sans-serif" font-size="28" font-weight="900" fill="#334155">Z</text>
     <text x="216" y="42" font-family="sans-serif" font-size="22" font-weight="900" fill="#475569">z</text>`
  ),
};

const WORD_CARDS: Record<string, string> = {
  PAN: card(
    '#FEF3C7',
    '#D97706',
    `<ellipse cx="140" cy="122" rx="78" ry="42" fill="#D97706" stroke="#78350F" stroke-width="5"/>
     <path d="M98 106 L114 122 M132 100 L148 118 M166 106 L180 122" stroke="#FDE68A" stroke-width="6" stroke-linecap="round"/>`
  ),
  LECHE: card(
    '#E0F2FE',
    '#0284C7',
    `<rect x="98" y="62" width="84" height="118" rx="10" fill="#FFFFFF" stroke="#0369A1" stroke-width="5"/>
     <polygon points="98,62 140,32 182,62" fill="#BAE6FD" stroke="#0369A1" stroke-width="5" stroke-linejoin="round"/>
     <rect x="112" y="96" width="56" height="34" rx="6" fill="#38BDF8"/>`
  ),
  MAMÁ: card(
    '#FCE7F3',
    '#DB2777',
    `<circle cx="140" cy="80" r="30" fill="#FDBA74" stroke="#9D174D" stroke-width="5"/>
     <path d="M110 74 C112 44, 168 44, 170 74" fill="#7C2D12"/>
     <path d="M84 184 C84 134, 196 134, 196 184 Z" fill="#EC4899" stroke="#9D174D" stroke-width="5"/>`
  ),
  PAPÁ: card(
    '#DBEAFE',
    '#2563EB',
    `<circle cx="140" cy="80" r="30" fill="#FDBA74" stroke="#1E40AF" stroke-width="5"/>
     <path d="M112 72 C116 48, 164 48, 168 72" fill="#3B2820"/>
     <path d="M84 184 C84 134, 196 134, 196 184 Z" fill="#2563EB" stroke="#1E40AF" stroke-width="5"/>`
  ),
  AGUA: card(
    '#E0F2FE',
    '#0284C7',
    `<path d="M140 38 C140 38 86 106 86 138 A54 54 0 0 0 194 138 C194 106 140 38 140 38 Z" fill="#38BDF8" stroke="#0369A1" stroke-width="5"/>
     <path d="M114 142 Q122 158 136 162" fill="none" stroke="#E0F2FE" stroke-width="6" stroke-linecap="round"/>`
  ),
  MESA: card(
    '#FFEDD5',
    '#C2410C',
    `<rect x="52" y="84" width="176" height="24" rx="8" fill="#B45309" stroke="#78350F" stroke-width="5"/>
     <rect x="70" y="108" width="18" height="72" fill="#92400E"/>
     <rect x="192" y="108" width="18" height="72" fill="#92400E"/>`
  ),
  SOL: card(
    '#FEF9C3',
    '#EAB308',
    `<circle cx="140" cy="110" r="42" fill="#FACC15" stroke="#CA8A04" stroke-width="5"/>
     <path d="M140 38 V58 M140 162 V182 M68 110 H88 M192 110 H212 M89 59 L103 73 M177 147 L191 161 M191 59 L177 73 M103 147 L89 161" stroke="#CA8A04" stroke-width="7" stroke-linecap="round"/>`
  ),
  PIE: card(
    '#F1F5F9',
    '#64748B',
    `<path d="M104 52 V126 C104 150 124 162 176 162 C196 162 200 142 182 136 L146 120 V52 Z" fill="#FDBA74" stroke="#9A3412" stroke-width="5" stroke-linejoin="round"/>`
  ),
  MANO: card(
    '#FEF3C7',
    '#D97706',
    `<rect x="98" y="100" width="84" height="68" rx="22" fill="#FDBA74" stroke="#9A3412" stroke-width="5"/>
     <path d="M106 100 V56 M128 96 V46 M150 96 V48 M172 102 V62 M80 126 L100 118" stroke="#9A3412" stroke-width="12" stroke-linecap="round"/>`
  ),
  PATO: card(
    '#ECFCCB',
    '#65A30D',
    `<ellipse cx="132" cy="134" rx="54" ry="34" fill="#FACC15" stroke="#A16207" stroke-width="5"/>
     <circle cx="172" cy="84" r="26" fill="#FACC15" stroke="#A16207" stroke-width="5"/>
     <polygon points="196,82 226,90 196,98" fill="#F97316" stroke="#9A3412" stroke-width="4"/>
     <circle cx="179" cy="79" r="4.5" fill="#1E293B"/>`
  ),
  CAMA: card(
    '#EDE9FE',
    '#7C3AED',
    `<rect x="52" y="106" width="176" height="52" rx="10" fill="#8B5CF6" stroke="#4C1D95" stroke-width="5"/>
     <rect x="64" y="80" width="48" height="26" rx="8" fill="#FFFFFF" stroke="#4C1D95" stroke-width="5"/>
     <rect x="52" y="66" width="16" height="108" fill="#4C1D95"/>
     <rect x="212" y="106" width="16" height="68" fill="#4C1D95"/>`
  ),
  CASA: card(
    '#DCFCE7',
    '#16A34A',
    `<polygon points="140,38 58,104 222,104" fill="#EF4444" stroke="#991B1B" stroke-width="5" stroke-linejoin="round"/>
     <rect x="78" y="104" width="124" height="76" fill="#FFFFFF" stroke="#334155" stroke-width="5"/>
     <rect x="122" y="130" width="36" height="50" fill="#92400E"/>`
  ),
};

const MOUTH_CARDS: Record<string, string> = {
  A: card('#FCE7F3', '#E11D48', `<ellipse cx="140" cy="110" rx="64" ry="52" fill="#F43F5E" stroke="#881337" stroke-width="5"/><ellipse cx="140" cy="112" rx="38" ry="32" fill="#4C0519"/><text x="140" y="198" text-anchor="middle" font-family="sans-serif" font-size="22" font-weight="900" fill="#881337">BOCA ABIERTA</text>`),
  E: card('#FCE7F3', '#E11D48', `<ellipse cx="140" cy="110" rx="70" ry="36" fill="#F43F5E" stroke="#881337" stroke-width="5"/><rect x="92" y="100" width="96" height="20" rx="10" fill="#4C0519"/><text x="140" y="198" text-anchor="middle" font-family="sans-serif" font-size="22" font-weight="900" fill="#881337">SONRISA SUAVE</text>`),
  I: card('#FCE7F3', '#E11D48', `<ellipse cx="140" cy="110" rx="74" ry="26" fill="#F43F5E" stroke="#881337" stroke-width="5"/><rect x="86" y="102" width="108" height="16" rx="8" fill="#FFFFFF"/><text x="140" y="198" text-anchor="middle" font-family="sans-serif" font-size="22" font-weight="900" fill="#881337">SONRISA ANCHA</text>`),
  O: card('#FCE7F3', '#E11D48', `<circle cx="140" cy="108" r="48" fill="#F43F5E" stroke="#881337" stroke-width="5"/><circle cx="140" cy="108" r="26" fill="#4C0519"/><text x="140" y="198" text-anchor="middle" font-family="sans-serif" font-size="22" font-weight="900" fill="#881337">BOCA REDONDA</text>`),
  U: card('#FCE7F3', '#E11D48', `<circle cx="140" cy="108" r="38" fill="#F43F5E" stroke="#881337" stroke-width="5"/><circle cx="140" cy="108" r="14" fill="#4C0519"/><text x="140" y="198" text-anchor="middle" font-family="sans-serif" font-size="22" font-weight="900" fill="#881337">LABIOS ADELANTE</text>`),
  MA: card('#FCE7F3', '#E11D48', `<path d="M78 108 Q140 90 202 108 Q140 126 78 108 Z" fill="#F43F5E" stroke="#881337" stroke-width="5"/><line x1="80" y1="108" x2="200" y2="108" stroke="#4C0519" stroke-width="5"/><text x="140" y="198" text-anchor="middle" font-family="sans-serif" font-size="22" font-weight="900" fill="#881337">LABIOS JUNTOS</text>`),
  PA: card('#FCE7F3', '#E11D48', `<ellipse cx="140" cy="108" rx="58" ry="34" fill="#F43F5E" stroke="#881337" stroke-width="5"/><ellipse cx="140" cy="108" rx="32" ry="16" fill="#4C0519"/><text x="140" y="198" text-anchor="middle" font-family="sans-serif" font-size="22" font-weight="900" fill="#881337">EXPLOSIÓN SUAVE</text>`),
};

export const DEFAULT_ASSETS: DefaultAsset[] = [
  ...Object.entries(EMOTION_CARDS).map(([label, url]) => ({ category: 'emotion' as const, label, url })),
  ...Object.entries(WORD_CARDS).map(([label, url]) => ({ category: 'word' as const, label, url })),
  ...Object.entries(MOUTH_CARDS).map(([label, url]) => ({ category: 'articuleme' as const, label, url })),
];

export const DEFAULT_ASSETS_BY_KEY = new Map(
  DEFAULT_ASSETS.map((a) => [photoKey({ category: a.category, label: a.label }), a]),
);
