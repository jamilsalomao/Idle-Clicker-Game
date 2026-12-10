// Lógica pura do replay da corrida (sem React), para poder ser testada.
// O resultado já vem pronto do motor; aqui só decidimos onde cada carro está a cada instante.

import type { RaceEntry, RaceResult } from "../engine/types";

export const LAPS = 2;
/** Tempo do vencedor para completar as voltas. */
export const WINNER_MS = 9000;
/**
 * Quanto o último colocado pode demorar a mais que o vencedor, no máximo (0,5 = 50%).
 * Comprime as diferenças de desempenho para a corrida não se arrastar.
 */
const SPREAD = 0.5;
/** Distância (em voltas) entre as filas do grid de largada. */
const GRID_GAP = 0.018;
const LANE_OFFSET = 4;
/** Depois da bandeirada o carro anda só mais um pouco e para; quem chegou antes para mais à frente. */
const PARK_FIRST = 0.05;
const PARK_GAP = 0.006;
/** Tempo extra no fim, com todos parados, antes de encerrar o replay. */
const END_PAUSE_MS = 1500;

export interface Runner {
  entry: RaceEntry;
  lane: number;
  gridOffset: number;
  /** Instante (ms) em que cruza a linha de chegada da última volta. */
  finishMs: number;
  /** Ordem de chegada entre quem terminou (0 = vencedor); -1 para quem abandonou. */
  finishRank: number;
}

export interface ReplayPlan {
  runners: Runner[];
  endMs: number;
}

export function buildReplay(race: RaceResult): ReplayPlan {
  const finishers = race.entries.filter((e) => !e.dnf);
  const best = Math.max(...finishers.map((e) => e.performance), 1);
  const rankOf = new Map(finishers.map((e, i) => [e, i]));
  // Grid de largada em ordem alfabética, para não entregar o resultado.
  const grid = [...race.entries].sort((a, b) => a.name.localeCompare(b.name));
  const runners = grid.map((entry, k) => {
    const ratio = Math.min(1, entry.performance / best);
    return {
      entry,
      lane: k % 2 === 0 ? -LANE_OFFSET : LANE_OFFSET,
      gridOffset: -0.012 - Math.floor(k / 2) * GRID_GAP,
      finishMs: WINNER_MS * (1 + SPREAD * (1 - ratio)),
      finishRank: rankOf.get(entry) ?? -1,
    };
  });
  const lastFinish = Math.max(WINNER_MS, ...runners.filter((r) => !r.entry.dnf).map((r) => r.finishMs));
  return { runners, endMs: lastFinish + END_PAUSE_MS };
}

/** Distância percorrida, em voltas, no instante `ms` (0 = linha de largada). */
export function distanceAt(r: Runner, ms: number): number {
  const raw = r.gridOffset + (LAPS - r.gridOffset) * (ms / r.finishMs);
  if (r.entry.dnf) return Math.min(raw, r.entry.dnfAt * LAPS);
  return Math.min(raw, LAPS + Math.max(0.005, PARK_FIRST - r.finishRank * PARK_GAP));
}

export function hasFinished(r: Runner, ms: number): boolean {
  return !r.entry.dnf && ms >= r.finishMs;
}

export function hasRetired(r: Runner, ms: number): boolean {
  return r.entry.dnf && distanceAt(r, ms) >= r.entry.dnfAt * LAPS;
}

/** Texto do placar: a volta do líder, ou "Bandeirada" quando alguém já cruzou a chegada. */
export function lapLabel(plan: ReplayPlan, ms: number): string {
  if (plan.runners.some((r) => hasFinished(r, ms))) return "Bandeirada";
  const leader = Math.max(0, ...plan.runners.filter((r) => !hasRetired(r, ms)).map((r) => distanceAt(r, ms)));
  return `Volta ${Math.min(LAPS, Math.floor(leader) + 1)}/${LAPS}`;
}
