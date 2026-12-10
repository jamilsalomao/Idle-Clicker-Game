// Fórmulas de economia: custos, poder do carro, renda e salários.

import {
  CAR_BASE_POWER,
  CATEGORIES,
  COST_GROWTH,
  DNF_BASE,
  DNF_DECAY,
  MILESTONES,
  PARTS,
  SPONSORSHIP,
  TRACKS,
  type CategoryDef,
  type TrackDef,
} from "./content";
import type { Car, CategoryId, Driver, GameState, PartId } from "./types";

/** Custo do próximo nível: base × 1,15^nível. */
export function levelCost(baseCost: number, level: number): number {
  return Math.ceil(baseCost * Math.pow(COST_GROWTH, level));
}

/** Multiplicador de marcos: dobra a cada marco atingido (10, 25, 50...). */
export function milestoneMultiplier(level: number): number {
  return Math.pow(2, MILESTONES.filter((m) => level >= m).length);
}

export function nextMilestone(level: number): number | null {
  return MILESTONES.find((m) => level < m) ?? null;
}

export function partDef(id: PartId) {
  const def = PARTS.find((p) => p.id === id);
  if (!def) throw new Error(`Peça desconhecida: ${id}`);
  return def;
}

/** Carro zerado, como o de um piloto recém-contratado. */
export function newCar(): Car {
  return { motor: 0, pneus: 0, aero: 0, confiabilidade: 0 };
}

export function partCost(car: Car, id: PartId): number {
  return levelCost(partDef(id).baseCost, car[id]);
}

export function carPower(car: Car): number {
  let power = CAR_BASE_POWER;
  for (const part of PARTS) {
    const level = car[part.id];
    power += part.powerPerLevel * level * milestoneMultiplier(level);
  }
  return power;
}

export function dnfChance(car: Car): number {
  return DNF_BASE * Math.pow(DNF_DECAY, car.confiabilidade);
}

export function sponsorshipCost(state: GameState): number {
  return levelCost(SPONSORSHIP.baseCost, state.sponsorship.level);
}

/** Bônus de fama na renda: cresce devagar (raiz quadrada) para não explodir. */
export function fameIncomeBonus(fame: number): number {
  return 1 + Math.sqrt(fame) / 20;
}

export function charismaIncomeBonus(state: GameState): number {
  const total = state.drivers.reduce((sum, d) => sum + d.charisma, 0);
  return 1 + total / 400;
}

/** Renda do patrocínio em dinheiro por segundo. */
export function sponsorshipIncome(state: GameState): number {
  const { level } = state.sponsorship;
  return (
    SPONSORSHIP.incomePerLevel *
    level *
    milestoneMultiplier(level) *
    fameIncomeBonus(state.fame) *
    charismaIncomeBonus(state)
  );
}

export function sponsorshipVaultCap(state: GameState): number {
  return sponsorshipIncome(state) * SPONSORSHIP.vaultSeconds;
}

export function salaryPerSecond(state: GameState): number {
  return state.drivers.reduce((sum, d) => sum + d.salaryPerMin, 0) / 60;
}

export function categoryDef(id: CategoryId): CategoryDef {
  const def = CATEGORIES.find((c) => c.id === id);
  if (!def) throw new Error(`Categoria desconhecida: ${id}`);
  return def;
}

export function categoryIndex(id: CategoryId): number {
  return CATEGORIES.findIndex((c) => c.id === id);
}

/** Cada piloto libera a categoria seguinte terminando entre os primeiros do campeonato anterior. */
export function isCategoryUnlocked(driver: Driver, id: CategoryId): boolean {
  return categoryIndex(id) <= driver.maxCategory;
}

/** Categoria mais alta em que a equipe tem piloto (kart se não tem nenhum). */
export function topCategory(state: GameState): CategoryId {
  let best = 0;
  for (const d of state.drivers) best = Math.max(best, categoryIndex(d.category));
  return CATEGORIES[best].id;
}

export function tracksFor(category: CategoryId): TrackDef[] {
  return TRACKS.filter((t) => t.category === category);
}

export function trackDef(id: string | undefined, category: CategoryId): TrackDef {
  return TRACKS.find((t) => t.id === id) ?? tracksFor(category)[0];
}

/** Poder de carro com que um piloto mediano disputa vitórias na categoria. */
export function recommendedPower(id: CategoryId): number {
  const cat = categoryDef(id);
  return Math.round(cat.opponentMax * 1.05);
}
