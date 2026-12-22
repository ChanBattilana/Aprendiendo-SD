// Caminos guía en un lienzo de 100x100. Cada glifo = trazos ordenados; el primer punto es el inicio.
export type Point = { x: number; y: number };
export type Stroke = Point[];
export type Glyph = { id: string; label: string; spoken: string; strokes: Stroke[] };

const line = (...c: number[]): Stroke => {
  const s: Stroke = [];
  for (let i = 0; i + 1 < c.length; i += 2) s.push({ x: c[i]!, y: c[i + 1]! });
  return s;
};
// Arco en grados; 0 = derecha, 90 = abajo. Ángulos decrecientes = antihorario en pantalla.
const arc = (cx: number, cy: number, rx: number, ry: number, from: number, to: number): Stroke => {
  const n = Math.max(2, Math.ceil(Math.abs(to - from) / 10));
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = ((from + ((to - from) * i) / n) * Math.PI) / 180;
    return { x: cx + rx * Math.cos(a), y: cy + ry * Math.sin(a) };
  });
};
const join = (...parts: Stroke[]): Stroke => parts.flat();
const g = (id: string, label: string, spoken: string, ...strokes: Stroke[]): Glyph => ({ id, label, spoken, strokes });

export const GLYPHS: Glyph[] = [
  g('vertical', 'LÍNEA PARADA', 'LÍNEA DE ARRIBA HACIA ABAJO', line(50, 12, 50, 88)),
  g('horizontal', 'LÍNEA ACOSTADA', 'LÍNEA HACIA EL COSTADO', line(12, 50, 88, 50)),
  g('diagonal', 'LÍNEA INCLINADA', 'LÍNEA INCLINADA', line(18, 18, 82, 82)),
  g('cruz', 'CRUZ', 'UNA CRUZ', line(50, 15, 50, 85), line(15, 50, 85, 50)),
  g('circulo', 'CÍRCULO', 'UN CÍRCULO', arc(50, 50, 34, 34, -90, -450)),
  g('zigzag', 'ZIGZAG', 'UN ZIGZAG', line(10, 65, 30, 35, 50, 65, 70, 35, 90, 65)),
  g('A', 'A', 'A', line(50, 12, 22, 88), line(50, 12, 78, 88), line(33, 60, 67, 60)),
  g('E', 'E', 'E', line(30, 12, 30, 88), line(30, 12, 74, 12), line(30, 50, 66, 50), line(30, 88, 74, 88)),
  g('I', 'I', 'I', line(50, 12, 50, 88)),
  g('O', 'O', 'O', arc(50, 50, 30, 38, -90, -450)),
  g('U', 'U', 'U', join(line(25, 12, 25, 62), arc(50, 62, 25, 26, 180, 0), line(75, 62, 75, 12))),
  g('M', 'M', 'MA', line(20, 88, 20, 12), line(20, 12, 50, 55, 80, 12), line(80, 12, 80, 88)),
  g('P', 'P', 'PA', line(30, 12, 30, 88), join(line(30, 12, 52, 12), arc(52, 31, 20, 19, -90, 90), line(52, 50, 30, 50))),
  g('T', 'T', 'TA', line(20, 12, 80, 12), line(50, 12, 50, 88)),
  g('N', 'N', 'NA', line(24, 88, 24, 12), line(24, 12, 76, 88), line(76, 88, 76, 12)),
  g('L', 'L', 'LA', line(30, 12, 30, 88, 74, 88)),
  g('0', '0', 'CERO', arc(50, 50, 24, 38, -90, -450)),
  g('1', '1', 'UNO', line(34, 30, 54, 12, 54, 88)),
  g('2', '2', 'DOS', join(arc(50, 32, 22, 20, 180, 380), line(30, 88, 76, 88))),
  g('3', '3', 'TRES', join(arc(46, 31, 22, 19, 200, 450), arc(46, 69, 24, 19, 270, 520))),
  g('4', '4', 'CUATRO', line(58, 12, 22, 62, 80, 62), line(62, 38, 62, 88)),
  g('5', '5', 'CINCO', line(36, 12, 32, 48), join(line(32, 48), arc(50, 65, 24, 23, 230, 500)), line(36, 12, 72, 12)),
  g('6', '6', 'SEIS', join(line(66, 12, 44, 30, 30, 52, 27, 68), arc(50, 68, 23, 20, 180, -180))),
  g('7', '7', 'SIETE', line(24, 12, 76, 12, 42, 88)),
  g('8', '8', 'OCHO', join(arc(50, 31, 19, 19, -90, -270), arc(50, 69, 22, 19, -90, 270), arc(50, 31, 19, 19, 90, -90))),
  g('9', '9', 'NUEVE', join(arc(50, 32, 22, 20, 0, -360), line(72, 32, 68, 62, 56, 88))),
];
export const glyphById = (id: string): Glyph | undefined => GLYPHS.find((x) => x.id === id);
