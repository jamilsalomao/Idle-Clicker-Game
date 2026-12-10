// Pilotos: geração, desempenho e evolução.

import { FIRST_NAMES, LAST_NAMES, RARITIES, SCOUTING, xpForLevel } from "./content";
import { pick, randInt, random } from "./rng";
import { newCar } from "./economy";
import type { Driver, GameState, Rarity } from "./types";

export function newId(state: GameState, prefix: string): string {
  state.nextId += 1;
  return `${prefix}${state.nextId}`;
}

export function randomName(state: GameState): string {
  return `${pick(state, FIRST_NAMES)} ${pick(state, LAST_NAMES)}`;
}

/** A fama da equipe aumenta a chance de aparecerem pilotos raros. */
export function rollRarity(state: GameState): Rarity {
  const w = { ...SCOUTING.baseWeights };
  w.bom += Math.min(40, state.fame / 10);
  w.estrela += Math.min(20, state.fame / 300);
  const total = w.comum + w.bom + w.estrela;
  let roll = random(state) * total;
  for (const r of ["estrela", "bom", "comum"] as Rarity[]) {
    roll -= w[r];
    if (roll < 0) return r;
  }
  return "comum";
}

export function generateDriver(state: GameState, rarity: Rarity): Driver {
  const def = RARITIES[rarity];
  const stat = () => randInt(state, def.statMin, def.statMax);
  const speed = stat();
  const consistency = stat();
  const charisma = stat();
  // Pilotos com atributos melhores pedem mais, dentro da mesma raridade.
  const quality = 0.8 + ((speed + consistency) / 2 - def.statMin) / (def.statMax - def.statMin) * 0.4;
  return {
    id: newId(state, "d"),
    name: randomName(state),
    rarity,
    speed,
    consistency,
    charisma,
    level: 1,
    xp: 0,
    salaryPerMin: Math.round(def.salaryPerMin * quality * 10) / 10,
    signingFee: Math.round(def.signingFee * quality),
    // Todo piloto novo começa do zero: no kart, com um carro sem melhorias.
    category: "kart",
    maxCategory: 0,
    car: newCar(),
  };
}

export function refreshCandidates(state: GameState): void {
  state.candidates = Array.from({ length: SCOUTING.poolSize }, () =>
    generateDriver(state, rollRarity(state)),
  );
  state.candidatesTimer = SCOUTING.refreshSeconds;
}

export function effectiveSpeed(d: Driver): number {
  return Math.min(100, d.speed + (d.level - 1) * 1.5);
}

export function effectiveConsistency(d: Driver): number {
  return Math.min(100, d.consistency + (d.level - 1));
}

/** Multiplicador do piloto sobre o poder do carro. Velocidade 30 ≈ 0,84; 80 ≈ 1,24. */
export function driverFactor(d: Driver, unpaid: boolean): number {
  return (0.6 + effectiveSpeed(d) / 125) * (unpaid ? 0.8 : 1);
}

/** Desvio do resultado: pilotos consistentes variam menos entre corridas. */
export function driverVariance(d: Driver): number {
  return 0.04 + (1 - effectiveConsistency(d) / 100) * 0.18;
}

export function gainXp(d: Driver, amount: number): void {
  const maxLevel = RARITIES[d.rarity].maxLevel;
  if (d.level >= maxLevel) return;
  d.xp += amount;
  while (d.level < maxLevel && d.xp >= xpForLevel(d.level)) {
    d.xp -= xpForLevel(d.level);
    d.level += 1;
  }
  if (d.level >= maxLevel) d.xp = 0;
}
