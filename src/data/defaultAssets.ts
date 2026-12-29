import { photoKey } from './exercisesCatalog';

type DefaultAsset = {
  category: 'word' | 'emotion' | 'articuleme';
  label: string;
  url: string;
};

const EMOTION_PHOTOS: Record<string, string> = {
  FELIZ: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=700&q=80',
  TRISTE: 'https://images.unsplash.com/photo-1516585427167-9f4af9627e6c?auto=format&fit=crop&w=700&q=80',
  ENOJADO: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=700&q=80',
  SORPRENDIDO: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=700&q=80',
  TRANQUILO: 'https://images.unsplash.com/photo-1506126613408-eca07ce68773?auto=format&fit=crop&w=700&q=80',
  CANSADO: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=700&q=80',
};

const WORD_PHOTOS: Record<string, string> = {
  PAN: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=700&q=80',
  LECHE: 'https://images.unsplash.com/photo-1563636619-e9143da7973b?auto=format&fit=crop&w=700&q=80',
  MAMÁ: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=700&q=80',
  PAPÁ: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=700&q=80',
  AGUA: 'https://images.unsplash.com/photo-1548839140-29a749e1cf4d?auto=format&fit=crop&w=700&q=80',
  MESA: 'https://images.unsplash.com/photo-1533090481720-856c6e3c1fdc?auto=format&fit=crop&w=700&q=80',
  SOL: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=700&q=80',
  PIE: 'https://images.unsplash.com/photo-1519824145371-296894a0daa9?auto=format&fit=crop&w=700&q=80',
  MANO: 'https://images.unsplash.com/photo-1518609878373-06d740f60d8b?auto=format&fit=crop&w=700&q=80',
  PATO: 'https://images.unsplash.com/photo-1555852095-64e7428df0fa?auto=format&fit=crop&w=700&q=80',
  CAMA: 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=700&q=80',
  CASA: 'https://images.unsplash.com/photo-1568605114967-8130f3a36994?auto=format&fit=crop&w=700&q=80',
};

const MOUTH_PHOTOS: Record<string, string> = {
  A: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=700&q=80',
  E: 'https://images.unsplash.com/photo-1531123897727-8f129e1688ce?auto=format&fit=crop&w=700&q=80',
  I: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=700&q=80',
  O: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=700&q=80',
  U: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=700&q=80',
  MA: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=700&q=80',
  PA: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=700&q=80',
};

export const DEFAULT_ASSETS: DefaultAsset[] = [
  ...Object.entries(EMOTION_PHOTOS).map(([label, url]) => ({ category: 'emotion' as const, label, url })),
  ...Object.entries(WORD_PHOTOS).map(([label, url]) => ({ category: 'word' as const, label, url })),
  ...Object.entries(MOUTH_PHOTOS).map(([label, url]) => ({ category: 'articuleme' as const, label, url })),
];

export const DEFAULT_ASSETS_BY_KEY = new Map(
  DEFAULT_ASSETS.map((a) => [photoKey({ category: a.category, label: a.label }), a]),
);
