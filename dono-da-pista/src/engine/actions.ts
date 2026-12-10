// Ações do jogador. Cada uma altera o estado recebido e devolve se deu certo.
// A interface sempre passa uma cópia do estado (ver store.ts), nunca o original.

import { DRIVER_SLOT_COSTS, MANAGERS, MAX_DRIVER_SLOTS, RARITIES } from "./content";
import { refreshCandidates } from "./drivers";
import { isCategoryUnlocked, partCost, sponsorshipCost } from "./economy";
import { resolveEvent } from "./events";
import { joinSeason, moveDriver, removeDriver } from "./season";
import type { CategoryId, GameState, ManagerId, PartId } from "./types";

export type ActionResult = { ok: true } | { ok: false; error: string };

const ok: ActionResult = { ok: true };
const fail = (error: string): ActionResult => ({ ok: false, error });

function spend(state: GameState, cost: number): boolean {
  if (state.money < cost) return false;
  state.money -= cost;
  return true;
}

/** Melhora uma peça do carro de um piloto. */
export function buyPart(state: GameState, driverId: string, id: PartId): ActionResult {
  const driver = state.drivers.find((d) => d.id === driverId);
  if (!driver) return fail("Piloto não encontrado");
  if (!spend(state, partCost(driver.car, id))) return fail("Dinheiro insuficiente");
  driver.car[id] += 1;
  return ok;
}

export function buySponsorship(state: GameState): ActionResult {
  if (!spend(state, sponsorshipCost(state))) return fail("Dinheiro insuficiente");
  state.sponsorship.level += 1;
  return ok;
}

export function collectSponsorship(state: GameState): ActionResult {
  const amount = state.sponsorship.pending;
  if (amount <= 0) return fail("O cofre está vazio");
  state.money += amount;
  state.stats.totalEarned += amount;
  state.sponsorship.pending = 0;
  return ok;
}

export function hireManager(state: GameState, id: ManagerId): ActionResult {
  if (state.managers[id]) return fail("Gerente já contratado");
  const def = MANAGERS.find((m) => m.id === id)!;
  if (!spend(state, def.cost)) return fail("Dinheiro insuficiente");
  state.managers[id] = true;
  return ok;
}

export function slotCost(state: GameState): number | null {
  if (state.driverSlots >= MAX_DRIVER_SLOTS) return null;
  return DRIVER_SLOT_COSTS[state.driverSlots];
}

export function buySlot(state: GameState): ActionResult {
  const cost = slotCost(state);
  if (cost === null) return fail("Máximo de vagas atingido");
  if (!spend(state, cost)) return fail("Dinheiro insuficiente");
  state.driverSlots += 1;
  return ok;
}

export function hireCandidate(state: GameState, candidateId: string): ActionResult {
  const candidate = state.candidates.find((c) => c.id === candidateId);
  if (!candidate) return fail("Piloto não está mais disponível");
  if (state.drivers.length >= state.driverSlots) return fail("Sem vaga na equipe");
  if (state.fame < RARITIES[candidate.rarity].fameRequired) return fail("Sua equipe ainda não tem fama suficiente");
  if (!spend(state, candidate.signingFee)) return fail("Dinheiro insuficiente");
  // O piloto novo começa do zero: kart, carro sem melhorias, no campeonato do ano em andamento.
  state.drivers.push(candidate);
  state.candidates = state.candidates.filter((c) => c.id !== candidateId);
  joinSeason(state, candidate);
  return ok;
}

export function fireDriver(state: GameState, driverId: string): ActionResult {
  if (!state.drivers.some((d) => d.id === driverId)) return fail("Piloto não encontrado");
  removeDriver(state, driverId);
  return ok;
}

export const SCOUT_NOW_COST = 40;

export function scoutNow(state: GameState): ActionResult {
  if (!spend(state, SCOUT_NOW_COST)) return fail("Dinheiro insuficiente");
  refreshCandidates(state);
  return ok;
}

/**
 * Muda um piloto de categoria. Ele entra no campeonato da nova categoria do ano em andamento;
 * se já houve etapas, começa sem pontos.
 */
export function setDriverCategory(state: GameState, driverId: string, id: CategoryId): ActionResult {
  const driver = state.drivers.find((d) => d.id === driverId);
  if (!driver) return fail("Piloto não encontrado");
  if (!isCategoryUnlocked(driver, id)) return fail("Categoria bloqueada: o piloto precisa terminar entre os 3 primeiros da anterior");
  if (driver.category === id) return ok;
  moveDriver(state, driver, id);
  return ok;
}

export function answerEvent(state: GameState, eventId: string, choiceIndex: number): ActionResult {
  return resolveEvent(state, eventId, choiceIndex) ? ok : fail("Essa proposta não está mais disponível");
}
