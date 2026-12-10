// Simulação de uma etapa do campeonato. O resultado é calculado na hora; a interface só anima depois.

import { PLAYER_TEAM, POSITION_FAME, POSITION_PRIZE, XP_PER_RACE, XP_WIN_BONUS } from "./content";
import { driverFactor, driverVariance, gainXp } from "./drivers";
import { carPower, categoryDef, dnfChance } from "./economy";
import { gaussian, randRange, random } from "./rng";
import { OPPONENT_DNF, OPPONENT_VARIANCE, pointsFor, recordRace, seasonDrivers } from "./season";
import type { GameState, RaceEntry, RaceResult, Season } from "./types";

/** Disputa a próxima etapa de um campeonato. */
export function runRace(state: GameState, season: Season): RaceResult {
  const cat = categoryDef(season.category);
  const trackId = season.calendar[season.round];

  const entries: RaceEntry[] = [];
  const blank = { position: 0, prize: 0, fame: 0, points: 0 };

  // Cada piloto corre com o próprio carro.
  for (const d of seasonDrivers(state, season)) {
    const noise = Math.max(0.5, 1 + gaussian(state) * driverVariance(d));
    const dnf = random(state) < dnfChance(d.car);
    entries.push({
      ...blank,
      name: d.name,
      team: PLAYER_TEAM,
      isPlayer: true,
      driverId: d.id,
      performance: carPower(d.car) * driverFactor(d, state.unpaid) * noise,
      dnf,
      dnfAt: dnf ? randRange(state, 0.2, 0.9) : 1,
    });
  }

  for (const rival of season.rivals) {
    const noise = Math.max(0.5, 1 + gaussian(state) * OPPONENT_VARIANCE);
    const dnf = random(state) < OPPONENT_DNF;
    entries.push({
      ...blank,
      name: rival.name,
      team: rival.team,
      isPlayer: false,
      driverId: rival.id,
      performance: rival.rating * noise,
      dnf,
      dnfAt: dnf ? randRange(state, 0.2, 0.9) : 1,
    });
  }

  // Quem termina, pelo desempenho; quem abandonou, por último (quem foi mais longe primeiro).
  entries.sort((a, b) => {
    if (a.dnf !== b.dnf) return a.dnf ? 1 : -1;
    return a.dnf ? b.dnfAt - a.dnfAt : b.performance - a.performance;
  });

  let totalPrize = 0;
  let totalFame = 0;
  entries.forEach((e, index) => {
    e.position = index + 1;
    e.points = pointsFor(e.position, e.dnf);
    if (!e.isPlayer || e.dnf) return;
    const driver = state.drivers.find((d) => d.id === e.driverId)!;
    e.prize = cat.firstPrize * POSITION_PRIZE[Math.min(index, POSITION_PRIZE.length - 1)];
    e.fame = (POSITION_FAME[index] ?? 0) * cat.fameMultiplier * (1 + driver.charisma / 100);
    totalPrize += e.prize;
    totalFame += e.fame;
    gainXp(driver, XP_PER_RACE + (index === 0 ? XP_WIN_BONUS : 0));
  });

  state.money += totalPrize;
  state.fame += totalFame;
  state.stats.totalEarned += totalPrize;
  state.stats.races += 1;
  const best = entries.find((e) => e.isPlayer && !e.dnf);
  if (best?.position === 1) state.stats.wins += 1;
  if (best && best.position <= 3) state.stats.podiums += 1;

  const result: RaceResult = {
    id: state.stats.races,
    category: season.category,
    trackId,
    year: season.year,
    day: season.raceDays[season.round],
    round: season.round + 1,
    rounds: season.calendar.length,
    entries,
    totalPrize,
    totalFame,
  };
  recordRace(season, entries);
  state.lastRace = result;
  return result;
}
