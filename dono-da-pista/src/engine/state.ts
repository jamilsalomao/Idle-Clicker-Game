// Estado inicial de uma partida nova.

import { FIRST_YEAR, START } from "./content";
import { generateDriver, refreshCandidates } from "./drivers";
import { buildEventDays } from "./events";
import { joinSeason } from "./season";
import type { GameState } from "./types";

export function newGame(seed: number = Date.now()): GameState {
  const state: GameState = {
    version: 4,
    time: 0,
    clock: { paused: false },
    money: START.money,
    fame: 0,
    rngSeed: seed | 0,
    sponsorship: { level: 0, pending: 0 },
    managers: { patrocinio: false, oficina: false },
    driverSlots: START.driverSlots,
    drivers: [],
    candidates: [],
    candidatesTimer: 0,
    date: { year: FIRST_YEAR, time: 0 },
    seasons: [],
    events: { days: [], index: 0 },
    lastYear: null,
    trophies: [],
    inbox: [],
    news: [],
    lastRace: null,
    unpaid: false,
    stats: { events: 0, races: 0, wins: 0, podiums: 0, totalEarned: 0 },
    nextId: 0,
  };

  // O primeiro piloto é um amador que aceita correr de graça.
  const rookie = generateDriver(state, "comum");
  rookie.signingFee = 0;
  state.drivers.push(rookie);
  joinSeason(state, rookie);
  state.events.days = buildEventDays(state);
  refreshCandidates(state);
  return state;
}
