// Simulador de balanceamento: um "jogador robô" guloso joga sozinho e medimos
// quanto tempo leva para cada marco. Rode com `npm run sim` depois de mexer em content.ts.

import { describe, expect, it } from "vitest";
import {
  buyPart,
  buySlot,
  buySponsorship,
  collectSponsorship,
  hireCandidate,
  hireManager,
  setDriverCategory,
  slotCost,
} from "../engine/actions";
import { CATEGORIES, MANAGERS, PARTS, RARITIES } from "../engine/content";
import { carPower, categoryIndex, isCategoryUnlocked, partCost, recommendedPower, sponsorshipCost } from "../engine/economy";
import { newGame } from "../engine/state";
import { advance } from "../engine/tick";
import type { GameState } from "../engine/types";

interface Milestones {
  firstWin?: number;
  firstManager?: number;
  firstTitle?: number;
  secondDriver?: number;
  regional?: number;
  nacional?: number;
  continental?: number;
}

/** Uma decisão por segundo, como um jogador atento clicando sempre no que vale mais. */
function botTurn(s: GameState, collectEverySec: number): void {
  if (Math.floor(s.time) % collectEverySec === 0) collectSponsorship(s);

  // Cada piloto sobe quando tem o acesso e o carro dele chega a 80% do poder recomendado.
  for (const d of s.drivers) {
    for (const cat of [...CATEGORIES].reverse()) {
      if (isCategoryUnlocked(d, cat.id) && carPower(d.car) >= recommendedPower(cat.id) * 0.8) {
        if (cat.id !== d.category) setDriverCategory(s, d.id, cat.id);
        break;
      }
    }
  }

  for (const m of MANAGERS) if (!s.managers[m.id] && s.money >= m.cost) hireManager(s, m.id);

  const slot = slotCost(s);
  if (slot !== null && s.money >= slot * 1.5) buySlot(s);

  if (s.drivers.length < s.driverSlots) {
    const affordable = s.candidates
      .filter((c) => c.signingFee <= s.money * 0.6 && s.fame >= RARITIES[c.rarity].fameRequired)
      .sort((a, b) => b.speed - a.speed);
    if (affordable[0]) hireCandidate(s, affordable[0].id);
  }

  // Junta dinheiro quando já tem metade do próximo gerente, como um jogador faria.
  const nextManager = MANAGERS.find((m) => !s.managers[m.id]);
  if (nextManager && s.money >= nextManager.cost * 0.5) return;

  // Gasta o resto na melhoria mais barata (peças ou patrocínio).
  for (let i = 0; i < 50; i++) {
    const options = [
      ...s.drivers.flatMap((d) => PARTS.map((p) => ({ cost: partCost(d.car, p.id), buy: () => buyPart(s, d.id, p.id) }))),
      { cost: sponsorshipCost(s), buy: () => buySponsorship(s) },
    ];
    const cheapest = options.reduce((a, b) => (b.cost < a.cost ? b : a));
    if (cheapest.cost > s.money) break;
    cheapest.buy();
  }
}

function simulate(seed: number, maxSeconds: number, collectEverySec = 10): Milestones {
  const s = newGame(seed);
  const m: Milestones = {};
  while (s.time < maxSeconds) {
    botTurn(s, collectEverySec);
    advance(s, 1);
    m.firstWin ??= s.stats.wins > 0 ? s.time : undefined;
    m.firstManager ??= s.managers.patrocinio || s.managers.oficina ? s.time : undefined;
    m.firstTitle ??= s.trophies.some((t) => t.position === 1) ? s.time : undefined;
    m.secondDriver ??= s.drivers.length >= 2 ? s.time : undefined;
    const top = Math.max(0, ...s.drivers.map((d) => categoryIndex(d.category)));
    m.regional ??= top >= 1 ? s.time : undefined;
    m.nacional ??= top >= 2 ? s.time : undefined;
    m.continental ??= top >= 3 ? s.time : undefined;
  }
  return m;
}

const fmt = (sec?: number) => (sec === undefined ? "—" : `${(sec / 60).toFixed(1)} min`);

describe("ritmo do jogo (jogador robô)", () => {
  const seeds = [1, 2, 3, 4, 5];
  const runs = seeds.map((seed) => simulate(seed, 6 * 3600));

  it("imprime os tempos até cada marco", () => {
    const keys: (keyof Milestones)[] = ["firstWin", "firstManager", "firstTitle", "secondDriver", "regional", "nacional", "continental"];
    const rows = keys.map((k) => `${k.padEnd(14)} ${runs.map((r) => fmt(r[k]).padStart(10)).join("")}`);
    console.log(`\nMarco          ${seeds.map((s) => `semente ${s}`.padStart(10)).join("")}\n${rows.join("\n")}\n`);
  });

  const median = (k: keyof Milestones) => {
    const v = runs.map((r) => r[k] ?? Infinity).sort((a, b) => a - b);
    return v[Math.floor(v.length / 2)];
  };

  // Metas de ritmo do documento de game design.
  it("primeira vitória em até 2 minutos", () => expect(median("firstWin")).toBeLessThanOrEqual(120));
  it("primeiro gerente entre 5 e 20 minutos", () => {
    expect(median("firstManager")).toBeGreaterThanOrEqual(5 * 60);
    expect(median("firstManager")).toBeLessThanOrEqual(20 * 60);
  });
  it("Regional entre 10 e 30 minutos", () => {
    expect(median("regional")).toBeGreaterThanOrEqual(10 * 60);
    expect(median("regional")).toBeLessThanOrEqual(30 * 60);
  });
});
