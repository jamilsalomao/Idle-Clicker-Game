// Salvar, carregar e progresso offline.

import { CATEGORIES, DAY_SECONDS, DAYS_PER_YEAR, FIRST_YEAR, OFFLINE } from "./content";
import { newCar } from "./economy";
import { buildEventDays } from "./events";
import { joinSeason } from "./season";
import { advance } from "./tick";
import type { AdvanceSummary, Car, CategoryId, Driver, GameState, Season } from "./types";

export const SAVE_KEY = "dono-da-pista-save";

interface SaveFile {
  savedAt: number; // epoch em ms
  state: GameState;
}

export function serialize(state: GameState, now: number): string {
  const file: SaveFile = { savedAt: now, state };
  return JSON.stringify(file);
}

/** Devolve null se o save estiver ausente, corrompido ou for de uma versão desconhecida. */
export function deserialize(raw: string | null): SaveFile | null {
  if (!raw) return null;
  try {
    const file = JSON.parse(raw) as SaveFile;
    if (!file?.state || typeof file.savedAt !== "number") return null;
    return { savedAt: file.savedAt, state: migrate(file.state) };
  } catch {
    return null;
  }
}

/** Fama que liberava cada categoria antes do campeonato (versão 1 do save). */
const V1_FAME_UNLOCK = [0, 100, 2500, 50000, 1000000];
/** Duração do dia em cada categoria até a versão 3 (antes do calendário único). */
const V3_DAY_SECONDS: Record<CategoryId, number> = { kart: 0.5, regional: 1, nacional: 2, continental: 3, mundial: 5 };

/** Campos de saves antigos que não existem mais no formato atual. */
interface LegacySeason extends Omit<Season, "playerResults"> {
  number: number;
  time: number;
  playerResults?: (number | null)[];
  eventDays?: number[];
  eventIndex?: number;
}
type Legacy = Omit<GameState, "version"> & {
  version: number;
  raceTimer?: number;
  parts?: Car;
  category?: CategoryId;
  maxCategory?: number;
  season?: LegacySeason;
  lastSeason?: unknown;
};

/** Ponto único para converter saves antigos quando o formato mudar. */
function migrate(raw: unknown): GameState {
  const state = raw as Legacy;
  if (state.version === 1) {
    // v1 → v2: categorias liberadas por fama viram acesso conquistado.
    const byFame = V1_FAME_UNLOCK.filter((fame) => state.fame >= fame).length - 1;
    const current = CATEGORIES.findIndex((c) => c.id === state.category);
    state.maxCategory = Math.max(byFame, current);
    state.trophies = [];
    state.lastRace = null;
    delete state.raceTimer;
    state.version = 2;
  }
  if (state.version === 2) {
    // v2 → v3: relógio, eventos do mês.
    state.clock = { paused: false };
    state.inbox = [];
    state.news = [];
    state.stats.events = 0;
    state.version = 3;
  }
  if (state.version === 3) toV4(state);
  if (state.version !== 4) throw new Error(`Versão de save desconhecida: ${state.version}`);
  // A pausa não sobrevive a fechar o jogo.
  state.clock = { paused: false };
  return state as GameState;
}

/**
 * v3 → v4: cada piloto tem carro, categoria e acesso próprios, e o calendário é um só para a equipe.
 * O piloto principal (o que mais pontuou) fica com o carro e a categoria da equipe;
 * os outros recomeçam no kart com um carro zerado.
 */
function toV4(state: Legacy): void {
  const old = state.season;
  const category = state.category ?? "kart";
  const oldDay = old ? Math.floor(old.time / V3_DAY_SECONDS[old.category]) : 0;
  state.date = { year: old?.year ?? FIRST_YEAR, time: Math.min(DAYS_PER_YEAR - 1, oldDay) * DAY_SECONDS };

  const points = (d: Driver) => old?.standings.find((r) => r.id === d.id)?.points ?? 0;
  const main = [...state.drivers].sort((a, b) => points(b) - points(a) || b.level - a.level)[0];
  for (const d of state.drivers) {
    const isMain = d === main;
    d.category = isMain ? category : "kart";
    d.maxCategory = isMain ? (state.maxCategory ?? 0) : 0;
    d.car = isMain ? { ...(state.parts ?? newCar()) } : newCar();
  }
  for (const c of state.candidates) {
    c.category = "kart";
    c.maxCategory = 0;
    c.car = newCar();
  }

  state.seasons = [];
  if (old && main && old.category === category) {
    state.seasons.push({
      year: old.year,
      category: old.category,
      calendar: old.calendar,
      raceDays: old.raceDays,
      round: old.round,
      rivals: old.rivals,
      standings: old.standings.filter((r) => !r.isPlayer || r.id === main.id),
      playerResults: old.playerResults ?? Array.from({ length: old.round }, () => null),
    });
  }
  const v4 = state as unknown as GameState;
  for (const d of state.drivers) joinSeason(v4, d);

  if (old?.eventDays) {
    state.events = { days: old.eventDays, index: old.eventIndex ?? 0 };
  } else {
    const days = buildEventDays(v4);
    state.events = { days, index: days.filter((d) => d * DAY_SECONDS <= state.date.time).length };
  }
  if (state.lastRace) {
    const race = state.lastRace as typeof state.lastRace & { season?: number };
    race.year = race.year ?? FIRST_YEAR + (race.season ?? 1) - 1;
    delete race.season;
  }
  state.lastYear = null;
  for (const t of state.trophies as (GameState["trophies"][number] & { season?: number })[]) delete t.season;
  delete state.parts;
  delete state.category;
  delete state.maxCategory;
  delete state.season;
  delete state.lastSeason;
  state.version = 4;
}

export interface OfflineReport extends AdvanceSummary {
  /** Tempo real que o jogador ficou fora, em segundos. */
  awaySeconds: number;
}

/**
 * Aplica o progresso de quando o jogo estava fechado: até OFFLINE.maxHours horas,
 * simuladas com OFFLINE.efficiency do tempo. Devolve null se ficou fora menos de 10 s.
 */
export function applyOffline(state: GameState, savedAt: number, now: number): OfflineReport | null {
  const awaySeconds = Math.max(0, (now - savedAt) / 1000);
  if (awaySeconds < 10) return null;
  // Com o jogo fechado o tempo sempre anda, mesmo que estivesse pausado.
  const gameSeconds = Math.min(awaySeconds, OFFLINE.maxHours * 3600) * OFFLINE.efficiency;
  return { ...advance(state, gameSeconds), awaySeconds };
}
