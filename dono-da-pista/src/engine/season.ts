// Campeonato: cada temporada é um ano, de 1º de janeiro a 31 de dezembro.
// As etapas caem em datas do calendário, os rivais são fixos o ano inteiro
// e no fim do ano saem a classificação, os prêmios e o acesso à categoria seguinte.

import {
  CATEGORIES,
  CHAMPIONSHIP_POINTS,
  DAY_SECONDS,
  DAYS_PER_YEAR,
  MONTH_DAYS,
  MONTHS,
  PLAYER_TEAM,
  PROMOTION_SPOTS,
  RIVAL_TEAMS,
  SEASON_FAME,
  SEASON_PRIZE,
} from "./content";
import { newId, randomName } from "./drivers";
import { categoryDef, categoryIndex, tracksFor } from "./economy";
import { gaussian, randInt, random, shuffle } from "./rng";
import type { Award, CategoryId, Driver, DriverSeasonResult, GameState, RaceEntry, Season, SeasonResult, StandingRow } from "./types";

// ---------- Calendário ----------

export function yearSeconds(): number {
  return DAYS_PER_YEAR * DAY_SECONDS;
}

/** Dia do ano de hoje (0 = 1º de janeiro). */
export function today(state: GameState): number {
  return Math.min(DAYS_PER_YEAR - 1, Math.floor(state.date.time / DAY_SECONDS));
}

/** "15 de março" para o dia do ano (0 = 1º de janeiro). */
export function dateLabel(day: number): string {
  let rest = Math.max(0, Math.min(DAYS_PER_YEAR - 1, Math.floor(day)));
  let month = 0;
  while (rest >= MONTH_DAYS[month]) {
    rest -= MONTH_DAYS[month];
    month += 1;
  }
  return `${rest + 1} de ${MONTHS[month]}`;
}

/** Dias até a próxima etapa do campeonato (0 = hoje), ou null se o ano dele acabou. */
export function daysToNextRace(state: GameState, season: Season): number | null {
  if (season.round >= season.raceDays.length) return null;
  return Math.max(0, season.raceDays[season.round] - today(state));
}

function raceDue(state: GameState, season: Season): boolean {
  return season.round < season.raceDays.length && season.raceDays[season.round] * DAY_SECONDS <= state.date.time;
}

/** Próximo campeonato com etapa marcada para agora, na ordem das datas. */
export function dueSeason(state: GameState): Season | null {
  let best: Season | null = null;
  for (const s of state.seasons) {
    if (raceDue(state, s) && (!best || s.raceDays[s.round] < best.raceDays[best.round])) best = s;
  }
  return best;
}

/** Datas das etapas espalhadas pelo ano, com alguma variação (de janeiro a dezembro). */
function buildRaceDays(state: GameState, rounds: number): number[] {
  const first = 20;
  const last = 340;
  const gap = (last - first) / Math.max(1, rounds - 1);
  return Array.from({ length: rounds }, (_, i) => {
    const jitter = i === 0 || i === rounds - 1 ? 0 : randInt(state, -8, 8);
    return Math.round(first + gap * i + jitter);
  });
}

function buildCalendar(state: GameState, category: CategoryId, rounds: number): string[] {
  const pool = shuffle(state, tracksFor(category)).map((t) => t.id);
  const calendar: string[] = [];
  while (calendar.length < rounds) calendar.push(...pool);
  calendar.length = rounds;
  // A primeira etapa não repete a pista da última corrida disputada.
  if (calendar.length > 1 && calendar[0] === state.lastRace?.trackId) [calendar[0], calendar[1]] = [calendar[1], calendar[0]];
  return calendar;
}

// ---------- Temporada ----------

function row(id: string, name: string, team: string, isPlayer: boolean): StandingRow {
  return { id, name, team, isPlayer, points: 0, wins: 0, podiums: 0 };
}

/** Variação dos rivais de uma corrida para outra (também usada em race.ts). */
export const OPPONENT_VARIANCE = 0.08;
export const OPPONENT_DNF = 0.05;

/** Etapa disputada antes de a equipe entrar no campeonato: só os rivais pontuam. */
function simulateRivalRound(state: GameState, season: Season): void {
  const runs = season.rivals
    .map((r) => ({ r, dnf: random(state) < OPPONENT_DNF, perf: r.rating * Math.max(0.5, 1 + gaussian(state) * OPPONENT_VARIANCE) }))
    .sort((a, b) => Number(a.dnf) - Number(b.dnf) || b.perf - a.perf);
  runs.forEach(({ r, dnf }, index) => {
    const line = season.standings.find((l) => l.id === r.id)!;
    line.points += pointsFor(index + 1, dnf);
    if (!dnf && index === 0) line.wins += 1;
    if (!dnf && index < 3) line.podiums += 1;
  });
  season.playerResults[season.round] = 0;
  season.round += 1;
}

/**
 * Campeonato do ano de uma categoria. Se a equipe entra com o ano em andamento,
 * as etapas que já passaram foram disputadas só pelos rivais.
 */
export function createSeason(state: GameState, category: CategoryId): Season {
  const cat = categoryDef(category);
  const rivalCount = cat.fieldSize - 1;
  const teams = shuffle(state, RIVAL_TEAMS);
  // Rivais espalhados pela faixa da categoria: sempre há um favorito e alguns azarões.
  const rivals = Array.from({ length: rivalCount }, (_, i) => ({
    id: newId(state, "r"),
    name: randomName(state),
    team: teams[i % teams.length],
    rating: cat.opponentMin + (cat.opponentMax - cat.opponentMin) * ((i + random(state)) / rivalCount),
  }));
  const season: Season = {
    year: state.date.year,
    category,
    calendar: buildCalendar(state, category, cat.rounds),
    raceDays: buildRaceDays(state, cat.rounds),
    round: 0,
    playerResults: [],
    rivals,
    standings: rivals.map((r) => row(r.id, r.name, r.team, false)),
  };
  const day = today(state);
  while (season.round < season.raceDays.length && season.raceDays[season.round] < day) simulateRivalRound(state, season);
  return season;
}

export function seasonFor(state: GameState, category: CategoryId): Season | undefined {
  return state.seasons.find((s) => s.category === category);
}

/** Pilotos da equipe que correm um campeonato. */
export function seasonDrivers(state: GameState, season: Season): Driver[] {
  return state.drivers.filter((d) => d.category === season.category);
}

/** Inscreve o piloto no campeonato da categoria dele (criando o campeonato se preciso). */
export function joinSeason(state: GameState, driver: Driver): Season {
  let season = seasonFor(state, driver.category);
  if (!season) {
    season = createSeason(state, driver.category);
    state.seasons.push(season);
    state.seasons.sort((a, b) => categoryIndex(a.category) - categoryIndex(b.category));
  }
  if (!season.standings.some((r) => r.id === driver.id)) season.standings.push(row(driver.id, driver.name, PLAYER_TEAM, true));
  return season;
}

/** Tira o piloto da tabela; o campeonato some quando não sobra ninguém da equipe nele. */
export function leaveSeason(state: GameState, driverId: string): void {
  for (const season of state.seasons) season.standings = season.standings.filter((r) => r.id !== driverId);
  state.seasons = state.seasons.filter((s) => s.standings.some((r) => r.isPlayer));
}

/** O piloto sai da equipe (dispensado ou vendido) e leva o carro dele. */
export function removeDriver(state: GameState, driverId: string): void {
  state.drivers = state.drivers.filter((d) => d.id !== driverId);
  leaveSeason(state, driverId);
}

/** Muda o piloto de categoria: ele sai do campeonato atual e entra no da nova categoria. */
export function moveDriver(state: GameState, driver: Driver, category: CategoryId): void {
  leaveSeason(state, driver.id);
  driver.category = category;
  joinSeason(state, driver);
}

export function sortStandings(rows: StandingRow[]): StandingRow[] {
  return [...rows].sort(
    (a, b) => b.points - a.points || b.wins - a.wins || b.podiums - a.podiums || a.name.localeCompare(b.name),
  );
}

export function pointsFor(position: number, dnf: boolean): number {
  return dnf ? 0 : (CHAMPIONSHIP_POINTS[position - 1] ?? 0);
}

/** Soma o resultado de uma corrida na tabela e avança a etapa. */
export function recordRace(season: Season, entries: RaceEntry[]): void {
  for (const e of entries) {
    let line = season.standings.find((r) => r.id === e.driverId);
    if (!line) {
      line = row(e.driverId, e.name, e.team, e.isPlayer);
      season.standings.push(line);
    }
    line.points += e.points;
    if (!e.dnf && e.position === 1) line.wins += 1;
    if (!e.dnf && e.position <= 3) line.podiums += 1;
  }
  const best = entries.find((e) => e.isPlayer && !e.dnf);
  season.playerResults[season.round] = best ? best.position : null;
  season.round += 1;
}

function bestBy(rows: StandingRow[], key: "wins" | "podiums"): StandingRow | null {
  const best = [...rows].sort((a, b) => b[key] - a[key] || b.points - a.points)[0];
  return best && best[key] > 0 ? best : null;
}

function yearAwards(table: StandingRow[]): Award[] {
  const award = (title: string, r: StandingRow, detail: string): Award => ({
    title,
    name: r.name,
    team: r.team,
    isPlayer: r.isPlayer,
    detail,
  });
  const awards: Award[] = [];
  if (table[0]) awards.push(award("Campeão", table[0], `${table[0].points} pontos`));
  if (table[1]) awards.push(award("Vice-campeão", table[1], `${table[1].points} pontos`));
  if (table[2]) awards.push(award("3º lugar", table[2], `${table[2].points} pontos`));
  const wins = bestBy(table, "wins");
  if (wins) awards.push(award("Rei das vitórias", wins, `${wins.wins} ${wins.wins === 1 ? "vitória" : "vitórias"}`));
  const podiums = bestBy(table, "podiums");
  if (podiums) awards.push(award("Mais pódios", podiums, `${podiums.podiums} pódios`));

  // Equipe do ano: soma os pontos de todos os pilotos de cada equipe.
  const teams = new Map<string, { points: number; isPlayer: boolean }>();
  for (const r of table) {
    const t = teams.get(r.team) ?? { points: 0, isPlayer: r.isPlayer };
    t.points += r.points;
    teams.set(r.team, t);
  }
  const [teamName, team] = [...teams.entries()].sort((a, b) => b[1].points - a[1].points)[0] ?? [];
  if (teamName && team) {
    awards.push({ title: "Equipe do ano", name: teamName, team: "", isPlayer: team.isPlayer, detail: `${team.points} pontos` });
  }
  return awards;
}

/** Fecha o campeonato: prêmios e troféus para os 3 primeiros, acesso à categoria seguinte. */
export function finishSeason(state: GameState, season: Season): SeasonResult {
  const cat = categoryDef(season.category);
  const table = sortStandings(season.standings);
  const index = categoryIndex(season.category);
  const next = CATEGORIES[index + 1];

  const team: DriverSeasonResult[] = [];
  table.forEach((line, i) => {
    if (!line.isPlayer) return;
    const position = line.points > 0 ? i + 1 : 0;
    const onPodium = position >= 1 && position <= SEASON_PRIZE.length;
    const prize = onPodium ? cat.firstPrize * SEASON_PRIZE[position - 1] : 0;
    const fame = onPodium ? SEASON_FAME[position - 1] * cat.fameMultiplier : 0;
    const qualified = position >= 1 && position <= PROMOTION_SPOTS && next !== undefined;
    if (onPodium) {
      state.money += prize;
      state.fame += fame;
      state.stats.totalEarned += prize;
      state.trophies.push({ year: season.year, category: season.category, position, driver: line.name });
    }
    const driver = state.drivers.find((d) => d.id === line.id);
    if (driver && qualified) driver.maxCategory = Math.max(driver.maxCategory, index + 1);
    team.push({ driverId: line.id, name: line.name, position, prize, fame, qualifiedFor: qualified ? next.id : null });
  });

  return { year: season.year, category: season.category, champion: table[0], team, standings: table, awards: yearAwards(table) };
}

/** 31 de dezembro: fecha todos os campeonatos e começa o ano seguinte, cada piloto na sua categoria. */
export function finishYear(state: GameState): void {
  const results = state.seasons.map((s) => finishSeason(state, s));
  state.lastYear = { year: state.date.year, results };
  state.date.year += 1;
  state.date.time = Math.max(0, state.date.time - yearSeconds());
  state.seasons = [];
  for (const d of state.drivers) joinSeason(state, d);
}
