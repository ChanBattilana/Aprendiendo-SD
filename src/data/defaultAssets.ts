import { photoKey } from './exercisesCatalog';

type DefaultAsset = {
  category: 'word' | 'emotion' | 'articuleme';
  label: string;
  url: string;
};

const svg = (bg: string, body: string) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 180"><rect width="240" height="180" rx="24" fill="${bg}"/>${body}</svg>`,
  )}`;

const EMOTION_SVGS: Record<string, string> = {
  FELIZ: svg('#FEF3C7', '<circle cx="120" cy="90" r="56" fill="#FBBF24" stroke="#92400E" stroke-width="5"/><circle cx="100" cy="76" r="6" fill="#1E293B"/><circle cx="140" cy="76" r="6" fill="#1E293B"/><path d="M96 102 Q120 128 144 102" fill="none" stroke="#1E293B" stroke-width="6" stroke-linecap="round"/>'),
  TRISTE: svg('#DBEAFE', '<circle cx="120" cy="90" r="56" fill="#93C5FD" stroke="#1E3A8A" stroke-width="5"/><circle cx="100" cy="76" r="6" fill="#1E293B"/><circle cx="140" cy="76" r="6" fill="#1E293B"/><path d="M96 116 Q120 96 144 116" fill="none" stroke="#1E293B" stroke-width="6" stroke-linecap="round"/><path d="M144 86 Q150 96 144 102 Q138 96 144 86 Z" fill="#2563EB"/>'),
  ENOJADO: svg('#FEE2E2', '<circle cx="120" cy="90" r="56" fill="#FCA5A5" stroke="#991B1B" stroke-width="5"/><path d="M88 64 L108 74 M152 64 L132 74" stroke="#1E293B" stroke-width="5" stroke-linecap="round"/><circle cx="100" cy="80" r="6" fill="#1E293B"/><circle cx="140" cy="80" r="6" fill="#1E293B"/><path d="M96 114 Q120 100 144 114" fill="none" stroke="#1E293B" stroke-width="6" stroke-linecap="round"/>'),
  SORPRENDIDO: svg('#EDE9FE', '<circle cx="120" cy="90" r="56" fill="#C4B5FD" stroke="#5B21B6" stroke-width="5"/><circle cx="100" cy="74" r="7" fill="#1E293B"/><circle cx="140" cy="74" r="7" fill="#1E293B"/><ellipse cx="120" cy="110" rx="12" ry="16" fill="#1E293B"/>'),
  TRANQUILO: svg('#D1FAE5', '<circle cx="120" cy="90" r="56" fill="#6EE7B7" stroke="#065F46" stroke-width="5"/><path d="M92 78 Q100 72 108 78 M132 78 Q140 72 148 78" fill="none" stroke="#1E293B" stroke-width="5" stroke-linecap="round"/><path d="M100 106 Q120 116 140 106" fill="none" stroke="#1E293B" stroke-width="5" stroke-linecap="round"/>'),
  CANSADO: svg('#E2E8F0', '<circle cx="120" cy="90" r="56" fill="#CBD5E1" stroke="#334155" stroke-width="5"/><path d="M90 78 L110 78 M130 78 L150 78" stroke="#1E293B" stroke-width="5" stroke-linecap="round"/><ellipse cx="120" cy="110" rx="10" ry="8" fill="#1E293B"/><text x="164" y="54" font-size="22" font-weight="bold" fill="#334155">Z</text>'),
};

const WORD_SVGS: Record<string, string> = {
  PAN: svg('#FEF3C7', '<ellipse cx="120" cy="98" rx="64" ry="34" fill="#D97706" stroke="#78350F" stroke-width="5"/><path d="M88 86 L102 98 M116 82 L130 96 M144 86 L154 98" stroke="#FDE68A" stroke-width="5" stroke-linecap="round"/>'),
  LECHE: svg('#E0F2FE', '<rect x="88" y="46" width="64" height="96" rx="8" fill="#FFFFFF" stroke="#0369A1" stroke-width="5"/><polygon points="88,46 120,24 152,46" fill="#BAE6FD" stroke="#0369A1" stroke-width="5"/><rect x="98" y="76" width="44" height="28" rx="4" fill="#38BDF8"/>'),
  MAMÁ: svg('#FCE7F3', '<circle cx="120" cy="64" r="24" fill="#FDBA74" stroke="#9D174D" stroke-width="4"/><path d="M76 144 C76 106 164 106 164 144" fill="#EC4899" stroke="#9D174D" stroke-width="4"/>'),
  PAPÁ: svg('#DBEAFE', '<circle cx="120" cy="64" r="24" fill="#FDBA74" stroke="#1E40AF" stroke-width="4"/><path d="M76 144 C76 106 164 106 164 144" fill="#2563EB" stroke="#1E40AF" stroke-width="4"/>'),
  AGUA: svg('#E0F2FE', '<path d="M120 34 C120 34 76 86 76 112 A44 44 0 0 0 164 112 C164 86 120 34 120 34 Z" fill="#38BDF8" stroke="#0284C7" stroke-width="5"/>'),
  MESA: svg('#FFEDD5', '<rect x="52" y="66" width="136" height="20" rx="6" fill="#B45309" stroke="#78350F" stroke-width="4"/><rect x="66" y="86" width="14" height="58" fill="#92400E"/><rect x="160" y="86" width="14" height="58" fill="#92400E"/>'),
  SOL: svg('#FEF9C3', '<circle cx="120" cy="90" r="34" fill="#FACC15" stroke="#CA8A04" stroke-width="5"/><path d="M120 30 V46 M120 134 V150 M60 90 H76 M164 90 H180 M78 48 L90 60 M150 120 L162 132 M162 48 L150 60 M90 120 L78 132" stroke="#CA8A04" stroke-width="6" stroke-linecap="round"/>'),
  PIE: svg('#F1F5F9', '<path d="M88 44 V104 C88 124 104 134 146 134 C162 134 166 118 152 112 L124 100 V44 Z" fill="#FDBA74" stroke="#9A3412" stroke-width="5" stroke-linejoin="round"/>'),
  MANO: svg('#FEF3C7', '<rect x="86" y="82" width="68" height="56" rx="18" fill="#FDBA74" stroke="#9A3412" stroke-width="4"/><path d="M92 82 V46 M110 80 V38 M128 80 V40 M146 84 V52 M72 104 L88 96" stroke="#9A3412" stroke-width="10" stroke-linecap="round"/>'),
  PATO: svg('#ECFCCB', '<ellipse cx="116" cy="110" rx="46" ry="30" fill="#FACC15" stroke="#A16207" stroke-width="4"/><circle cx="148" cy="68" r="22" fill="#FACC15" stroke="#A16207" stroke-width="4"/><polygon points="168,66 192,72 168,78" fill="#F97316" stroke="#9A3412" stroke-width="3"/><circle cx="154" cy="64" r="3.5" fill="#1E293B"/>'),
  CAMA: svg('#EDE9FE', '<rect x="48" y="86" width="144" height="44" rx="8" fill="#8B5CF6" stroke="#4C1D95" stroke-width="4"/><rect x="56" y="64" width="40" height="22" rx="6" fill="#FFFFFF" stroke="#4C1D95" stroke-width="4"/><rect x="48" y="54" width="14" height="90" fill="#4C1D95"/><rect x="178" y="86" width="14" height="58" fill="#4C1D95"/>'),
  CASA: svg('#DCFCE7', '<polygon points="120,34 52,88 188,88" fill="#EF4444" stroke="#991B1B" stroke-width="5" stroke-linejoin="round"/><rect x="68" y="88" width="104" height="62" fill="#FFFFFF" stroke="#334155" stroke-width="5"/><rect x="106" y="108" width="28" height="42" fill="#92400E"/>'),
};

const MOUTH_SVGS: Record<string, string> = {
  A: svg('#FCE7F3', '<ellipse cx="120" cy="90" rx="52" ry="44" fill="#F43F5E" stroke="#881337" stroke-width="5"/><ellipse cx="120" cy="92" rx="30" ry="26" fill="#4C0519"/>'),
  E: svg('#FCE7F3', '<ellipse cx="120" cy="90" rx="58" ry="30" fill="#F43F5E" stroke="#881337" stroke-width="5"/><rect x="82" y="82" width="76" height="16" rx="8" fill="#4C0519"/>'),
  I: svg('#FCE7F3', '<ellipse cx="120" cy="90" rx="62" ry="22" fill="#F43F5E" stroke="#881337" stroke-width="5"/><rect x="76" y="84" width="88" height="12" rx="6" fill="#FFFFFF"/>'),
  O: svg('#FCE7F3', '<circle cx="120" cy="90" r="42" fill="#F43F5E" stroke="#881337" stroke-width="5"/><circle cx="120" cy="90" r="22" fill="#4C0519"/>'),
  U: svg('#FCE7F3', '<circle cx="120" cy="90" r="34" fill="#F43F5E" stroke="#881337" stroke-width="5"/><circle cx="120" cy="90" r="12" fill="#4C0519"/>'),
  MA: svg('#FCE7F3', '<path d="M72 90 Q120 76 168 90 Q120 104 72 90 Z" fill="#F43F5E" stroke="#881337" stroke-width="5"/><line x1="74" y1="90" x2="166" y2="90" stroke="#4C0519" stroke-width="4"/>'),
  PA: svg('#FCE7F3', '<ellipse cx="120" cy="90" rx="48" ry="30" fill="#F43F5E" stroke="#881337" stroke-width="5"/><ellipse cx="120" cy="90" rx="26" ry="14" fill="#4C0519"/>'),
};

export const DEFAULT_ASSETS: DefaultAsset[] = [
  ...Object.entries(EMOTION_SVGS).map(([label, url]) => ({ category: 'emotion' as const, label, url })),
  ...Object.entries(WORD_SVGS).map(([label, url]) => ({ category: 'word' as const, label, url })),
  ...Object.entries(MOUTH_SVGS).map(([label, url]) => ({ category: 'articuleme' as const, label, url })),
];

export const DEFAULT_ASSETS_BY_KEY = new Map(
  DEFAULT_ASSETS.map((a) => [photoKey({ category: a.category, label: a.label }), a]),
);
