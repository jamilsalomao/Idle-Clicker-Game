// Gerador aleatório determinístico (mulberry32). A semente fica salva no estado,
// então a mesma partida sempre produz os mesmos resultados — bom para testes e para o offline.

interface Seeded {
  rngSeed: number;
}

export function random(s: Seeded): number {
  s.rngSeed = (s.rngSeed + 0x6d2b79f5) | 0;
  let t = s.rngSeed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function randRange(s: Seeded, min: number, max: number): number {
  return min + random(s) * (max - min);
}

export function randInt(s: Seeded, min: number, max: number): number {
  return Math.floor(randRange(s, min, max + 1));
}

export function pick<T>(s: Seeded, items: readonly T[]): T {
  return items[Math.floor(random(s) * items.length)];
}

/** Normal padrão (média 0, desvio 1) pelo método de Box-Muller. */
export function gaussian(s: Seeded): number {
  const u = Math.max(random(s), 1e-9);
  const v = random(s);
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

export function shuffle<T>(s: Seeded, items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random(s) * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
