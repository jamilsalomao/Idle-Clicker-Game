import { describe, expect, it } from "vitest";
import { runRace } from "../engine/race";
import { newGame } from "../engine/state";
import { buildReplay, distanceAt, hasFinished, LAPS, lapLabel } from "./raceReplay";

/** Várias corridas: quando o ano de etapas acaba, começa outro campeonato do kart. */
function races(count: number) {
  return Array.from({ length: count }, (_, i) => {
    const s = newGame(7 + Math.floor(i / 10));
    for (let k = 0; k < i % 10; k++) runRace(s, s.seasons[0]);
    return runRace(s, s.seasons[0]);
  });
}

describe("replay da corrida", () => {
  it("nenhum carro passa das voltas da corrida, mesmo com diferenças grandes de desempenho", () => {
    for (const race of races(40)) {
      // Força um último colocado muito lento, como no caso em que o líder dava 6 voltas.
      race.entries[race.entries.length - 1].performance *= 0.2;
      const plan = buildReplay(race);
      for (let ms = 0; ms <= plan.endMs; ms += 100) {
        for (const r of plan.runners) expect(distanceAt(r, ms)).toBeLessThan(LAPS + 0.06);
      }
    }
  });

  it("todos que terminam completam exatamente as voltas", () => {
    for (const race of races(20)) {
      const plan = buildReplay(race);
      for (const r of plan.runners) {
        if (r.entry.dnf) continue;
        expect(distanceAt(r, r.finishMs)).toBeCloseTo(LAPS, 5);
        expect(hasFinished(r, plan.endMs)).toBe(true);
      }
    }
  });

  it("cruzam a linha na ordem do resultado", () => {
    for (const race of races(20)) {
      const plan = buildReplay(race);
      const byFinish = plan.runners.filter((r) => !r.entry.dnf).sort((a, b) => a.finishMs - b.finishMs);
      const expected = race.entries.filter((e) => !e.dnf);
      expect(byFinish.map((r) => r.entry)).toEqual(expected);
    }
  });

  it("a corrida não se arrasta: o último chega no máximo 50% depois do vencedor", () => {
    for (const race of races(20)) {
      const plan = buildReplay(race);
      const times = plan.runners.filter((r) => !r.entry.dnf).map((r) => r.finishMs);
      expect(Math.max(...times)).toBeLessThanOrEqual(Math.min(...times) * 1.5 + 1e-6);
    }
  });

  it("o placar de voltas acompanha o líder", () => {
    const plan = buildReplay(races(1)[0]);
    expect(lapLabel(plan, 0)).toBe(`Volta 1/${LAPS}`);
    const winner = plan.runners.find((r) => r.finishRank === 0)!;
    expect(lapLabel(plan, winner.finishMs * 0.75)).toBe(`Volta 2/${LAPS}`);
    expect(lapLabel(plan, winner.finishMs + 1)).toBe("Bandeirada");
  });
});
