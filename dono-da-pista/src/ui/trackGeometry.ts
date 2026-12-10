// Traçados dos circuitos. Cada um é uma lista de pontos de controle num quadro 400×240,
// suavizada numa curva fechada (Catmull-Rom) e amostrada para os carros andarem nela.

export const VIEW_W = 400;
export const VIEW_H = 240;

type Pt = [number, number];

export const LAYOUTS: Pt[][] = [
  // 0 · oval
  [[80, 55], [320, 55], [368, 120], [320, 185], [80, 185], [32, 120]],
  // 1 · feijão
  [[60, 70], [180, 40], [300, 50], [362, 110], [320, 192], [220, 168], [140, 200], [44, 168]],
  // 2 · em L
  [[50, 50], [250, 40], [292, 82], [250, 122], [338, 148], [350, 198], [60, 202], [34, 130]],
  // 3 · cotovelo duplo
  [[50, 62], [150, 40], [200, 108], [250, 40], [350, 66], [362, 190], [200, 204], [56, 192]],
  // 4 · triângulo
  [[200, 34], [362, 186], [300, 210], [200, 162], [100, 210], [38, 186]],
  // 5 · chicane central
  [[38, 120], [92, 42], [200, 72], [308, 42], [364, 120], [308, 200], [200, 168], [92, 200]],
  // 6 · kart sinuoso
  [[58, 50], [150, 46], [176, 108], [232, 50], [342, 60], [352, 140], [282, 146], [328, 200], [160, 206], [118, 150], [46, 168]],
  // 7 · retão longo
  [[40, 92], [358, 58], [370, 112], [250, 138], [350, 188], [64, 204], [30, 152]],
];

/** Em qual trecho (do ponto i ao i+1) fica a linha de largada: no meio de uma reta. */
const START_SEGMENT = [0, 1, 0, 5, 5, 1, 3, 0];

export interface SampledTrack {
  /** Distância da linha de largada a partir do primeiro ponto. */
  startLen: number;
  pts: { x: number; y: number }[];
  /** Distância acumulada até cada ponto. */
  cum: number[];
  length: number;
  /** Caminho SVG fechado. */
  d: string;
}

const SAMPLES_PER_SEGMENT = 40;

function catmullRom(p0: number, p1: number, p2: number, p3: number, t: number): number {
  const t2 = t * t;
  const t3 = t2 * t;
  return 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
}

function sample(points: Pt[], startSegment: number): SampledTrack {
  const n = points.length;
  const at = (i: number) => points[((i % n) + n) % n];
  const pts: { x: number; y: number }[] = [];
  for (let i = 0; i < n; i++) {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let s = 0; s < SAMPLES_PER_SEGMENT; s++) {
      const t = s / SAMPLES_PER_SEGMENT;
      pts.push({ x: catmullRom(p0[0], p1[0], p2[0], p3[0], t), y: catmullRom(p0[1], p1[1], p2[1], p3[1], t) });
    }
  }
  const cum = [0];
  for (let i = 1; i <= pts.length; i++) {
    const a = pts[i - 1];
    const b = pts[i % pts.length];
    cum.push(cum[i - 1] + Math.hypot(b.x - a.x, b.y - a.y));
  }
  const d = `M${pts.map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join("L")}Z`;
  const startLen = cum[startSegment * SAMPLES_PER_SEGMENT + SAMPLES_PER_SEGMENT / 2];
  return { startLen, pts, cum, length: cum[cum.length - 1], d };
}

const cache = new Map<number, SampledTrack>();

export function trackShape(layout: number): SampledTrack {
  const index = ((layout % LAYOUTS.length) + LAYOUTS.length) % LAYOUTS.length;
  let shape = cache.get(index);
  if (!shape) {
    shape = sample(LAYOUTS[index], START_SEGMENT[index] ?? 0);
    cache.set(index, shape);
  }
  return shape;
}

/**
 * Posição e direção na pista para uma fração da volta (0 = linha de largada).
 * `lateral` desloca para o lado (positivo = à direita de quem dirige), para os carros andarem lado a lado.
 */
export function pointAt(track: SampledTrack, lapFraction: number, lateral = 0): { x: number; y: number; angle: number } {
  const frac = ((lapFraction % 1) + 1) % 1;
  const target = (frac * track.length + track.startLen) % track.length;
  let lo = 0;
  let hi = track.cum.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (track.cum[mid] <= target) lo = mid;
    else hi = mid;
  }
  const a = track.pts[lo % track.pts.length];
  const b = track.pts[(lo + 1) % track.pts.length];
  const segLen = track.cum[lo + 1] - track.cum[lo] || 1;
  const t = (target - track.cum[lo]) / segLen;
  const angle = Math.atan2(b.y - a.y, b.x - a.x);
  const x = a.x + (b.x - a.x) * t - Math.sin(angle) * lateral;
  const y = a.y + (b.y - a.y) * t + Math.cos(angle) * lateral;
  return { x, y, angle: (angle * 180) / Math.PI };
}
