// Avança o jogo no tempo. O mesmo código roda a cada quadro e para o progresso offline.

import { OFFICE_MANAGER_BUDGET, PARTS } from "./content";
import { refreshCandidates } from "./drivers";
import {
  partCost,
  salaryPerSecond,
  sponsorshipCost,
  sponsorshipIncome,
  sponsorshipVaultCap,
} from "./economy";
import { CATEGORIES, DAY_SECONDS } from "./content";
import { runRace } from "./race";
import { buildEventDays, fireEvent } from "./events";
import { dueSeason, finishYear, yearSeconds } from "./season";
import type { AdvanceSummary, GameState } from "./types";

/** Maior passo de simulação, em segundos. Passos longos são quebrados neste tamanho. */
const MAX_STEP = 1;

export function advance(state: GameState, seconds: number): AdvanceSummary {
  const before = {
    races: state.stats.races,
    wins: state.stats.wins,
    earned: state.stats.totalEarned,
    fame: state.fame,
    year: state.date.year,
    events: state.stats.events,
    titles: titles(state),
    maxCategory: maxCategory(state),
  };
  let remaining = Math.max(0, seconds);
  while (remaining > 0) {
    const dt = Math.min(MAX_STEP, remaining);
    step(state, dt);
    remaining -= dt;
  }
  return {
    seconds,
    races: state.stats.races - before.races,
    wins: state.stats.wins - before.wins,
    moneyEarned: state.stats.totalEarned - before.earned,
    fameEarned: state.fame - before.fame,
    seasons: state.date.year - before.year,
    titles: titles(state) - before.titles,
    events: state.stats.events - before.events,
    unlocked: maxCategory(state) > before.maxCategory ? CATEGORIES[maxCategory(state)].id : null,
  };
}

function maxCategory(state: GameState): number {
  return state.drivers.reduce((best, d) => Math.max(best, d.maxCategory), 0);
}

function titles(state: GameState): number {
  return state.trophies.filter((t) => t.position === 1).length;
}

function step(state: GameState, dt: number): void {
  state.time += dt;

  // Patrocínio: enche o cofre; com gerente, vai direto para o caixa.
  const income = sponsorshipIncome(state) * dt;
  if (state.managers.patrocinio) {
    const collected = income + state.sponsorship.pending;
    state.money += collected;
    state.stats.totalEarned += collected;
    state.sponsorship.pending = 0;
  } else {
    state.sponsorship.pending = Math.min(sponsorshipVaultCap(state), state.sponsorship.pending + income);
  }

  // Salários: nunca deixam o caixa negativo; sem dinheiro, os pilotos ficam desmotivados.
  const salary = salaryPerSecond(state) * dt;
  if (state.money >= salary) {
    state.money -= salary;
    state.unpaid = false;
  } else {
    state.unpaid = true;
  }

  state.candidatesTimer -= dt;
  if (state.candidatesTimer <= 0) refreshCandidates(state);

  // Calendário: as etapas de cada campeonato acontecem nas suas datas; em 31 de dezembro o ano fecha.
  // Sem piloto contratado o calendário para, para a equipe não perder etapas.
  if (state.drivers.length > 0) {
    state.date.time += dt;
    // Corridas e eventos que chegaram, na ordem do calendário (corrida primeiro no mesmo dia).
    for (;;) {
      const season = dueSeason(state);
      const eventDay = state.events.days[state.events.index];
      const eventDue = eventDay !== undefined && eventDay * DAY_SECONDS <= state.date.time;
      if (!season && !eventDue) break;
      if (eventDue && (!season || eventDay < season.raceDays[season.round])) {
        state.events.index += 1;
        state.stats.events += 1;
        fireEvent(state, eventDay);
      } else {
        runRace(state, season!);
      }
    }
    if (state.date.time >= yearSeconds()) newYear(state);
  }

  if (state.managers.oficina) officeManagerBuy(state);
}

/** Fecha o ano e monta o calendário de eventos do ano seguinte. */
export function newYear(state: GameState): void {
  finishYear(state);
  state.events = { days: buildEventDays(state), index: 0 };
}

/** O Chefe da Oficina compra a melhoria mais barata (de qualquer carro) que custe até 25% do caixa. */
function officeManagerBuy(state: GameState): void {
  const options: { cost: number; buy: () => void }[] = state.drivers.flatMap((d) =>
    PARTS.map((p) => ({
      cost: partCost(d.car, p.id),
      buy: () => {
        d.car[p.id] += 1;
      },
    })),
  );
  options.push({
    cost: sponsorshipCost(state),
    buy: () => {
      state.sponsorship.level += 1;
    },
  });
  const cheapest = options.reduce((a, b) => (b.cost < a.cost ? b : a));
  if (cheapest.cost <= state.money * OFFICE_MANAGER_BUDGET) {
    state.money -= cheapest.cost;
    cheapest.buy();
  }
}
