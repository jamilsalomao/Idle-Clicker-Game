// Tipos do estado do jogo. O motor (src/engine) não conhece React.

export type PartId = "motor" | "pneus" | "aero" | "confiabilidade";
export type CategoryId = "kart" | "regional" | "nacional" | "continental" | "mundial";
export type Rarity = "comum" | "bom" | "estrela";
export type ManagerId = "patrocinio" | "oficina";

export type Car = Record<PartId, number>;

export interface Driver {
  id: string;
  name: string;
  rarity: Rarity;
  speed: number; // 1..100
  consistency: number; // 1..100
  charisma: number; // 1..100
  level: number;
  xp: number;
  salaryPerMin: number;
  signingFee: number;
  /** Categoria em que o piloto corre. Cada piloto tem a própria carreira. */
  category: CategoryId;
  /** Índice (em CATEGORIES) da categoria mais alta que o piloto já conquistou. */
  maxCategory: number;
  /** Carro do piloto: nível de cada peça. Cada piloto começa com um carro zerado. */
  car: Car;
}

export interface RaceEntry {
  name: string;
  team: string;
  isPlayer: boolean;
  /** Id do piloto da equipe ou do rival da temporada. */
  driverId: string;
  performance: number;
  dnf: boolean;
  /** Fração da corrida completada antes de abandonar (para a animação). */
  dnfAt: number;
  position: number;
  prize: number;
  fame: number;
  /** Pontos no campeonato. */
  points: number;
}

export interface RaceResult {
  id: number;
  category: CategoryId;
  trackId: string;
  year: number;
  /** Dia do ano da corrida (0 = 1º de janeiro). */
  day: number;
  /** Etapa desta corrida (começa em 1) e total de etapas da temporada. */
  round: number;
  rounds: number;
  entries: RaceEntry[]; // ordenado pela posição final
  totalPrize: number;
  totalFame: number;
}

export interface Stats {
  events: number;
  races: number;
  wins: number;
  podiums: number;
  totalEarned: number;
}

/** Rival fixo durante a temporada inteira. */
export interface SeasonRival {
  id: string;
  name: string;
  team: string;
  /** Desempenho médio; cada corrida varia um pouco em torno dele. */
  rating: number;
}

export interface StandingRow {
  id: string;
  name: string;
  team: string;
  isPlayer: boolean;
  points: number;
  wins: number;
  podiums: number;
}

/** Campeonato de uma categoria no ano. Pilotos da equipe na mesma categoria correm o mesmo campeonato. */
export interface Season {
  year: number;
  category: CategoryId;
  /** Pistas de cada etapa, em ordem. */
  calendar: string[];
  /** Dia do ano (0 = 1º de janeiro) de cada etapa. */
  raceDays: number[];
  /** Etapas já disputadas. */
  round: number;
  rivals: SeasonRival[];
  standings: StandingRow[];
  /** Melhor posição da equipe em cada etapa (null = ninguém terminou; 0 = a equipe ainda não corria). */
  playerResults: (number | null)[];
}

/** Dias do ano com eventos (notícias ou propostas). */
export interface EventCalendar {
  days: number[];
  /** Quantos desses eventos já aconteceram. */
  index: number;
}

/** Data de hoje no jogo. */
export interface GameDate {
  year: number;
  /** Segundos de jogo desde 1º de janeiro. */
  time: number;
}

/** Efeito de um evento no estado. Os valores já vêm calculados para a categoria atual. */
export interface EventEffect {
  money: number;
  fame: number;
  xp: number;
  /** A equipe perde o piloto do evento (ex.: vendido para um rival). */
  loseDriver: boolean;
}

/** Notícia já resolvida, para o mural. */
export interface NewsItem {
  id: string;
  year: number;
  day: number;
  title: string;
  text: string;
  effect: EventEffect;
  /** Resposta a uma proposta (o jogador já viu o resultado no modal). */
  proposal?: boolean;
}

export interface PendingChoice {
  label: string;
  /** O que pode acontecer, com a chance de cada resultado (a interface mostra o resumo). */
  outcomes: { chance: number; effect: EventEffect }[];
}

/** Proposta esperando a decisão do jogador. */
export interface PendingEvent {
  id: string;
  defId: string;
  year: number;
  day: number;
  title: string;
  text: string;
  driverId: string | null;
  /** Nomes usados no texto, guardados para os resultados falarem das mesmas pessoas. */
  vars: Record<string, string>;
  choices: PendingChoice[];
}

export interface Award {
  title: string;
  name: string;
  team: string;
  isPlayer: boolean;
  detail: string;
}

/** Como um piloto da equipe terminou o campeonato. */
export interface DriverSeasonResult {
  driverId: string;
  name: string;
  /** Posição final (0 se não pontuou). */
  position: number;
  prize: number;
  fame: number;
  /** Categoria seguinte, se o piloto terminou na zona de acesso. */
  qualifiedFor: CategoryId | null;
}

export interface SeasonResult {
  year: number;
  category: CategoryId;
  champion: StandingRow;
  /** Pilotos da equipe, do melhor para o pior. */
  team: DriverSeasonResult[];
  standings: StandingRow[];
  awards: Award[];
}

/** Fechamento do ano: um resultado por campeonato que a equipe disputou. */
export interface YearResult {
  year: number;
  results: SeasonResult[];
}

export interface Trophy {
  year: number;
  category: CategoryId;
  /** 1, 2 ou 3. */
  position: number;
  driver: string;
}

export interface Clock {
  /** Pausado pelo jogador: o calendário para enquanto o jogo está aberto. */
  paused: boolean;
}

export interface GameState {
  version: 4;
  /** Segundos de jogo simulados desde o início. */
  time: number;
  clock: Clock;
  money: number;
  fame: number;
  rngSeed: number;
  sponsorship: { level: number; pending: number };
  managers: Record<ManagerId, boolean>;
  driverSlots: number;
  drivers: Driver[];
  candidates: Driver[];
  candidatesTimer: number;
  date: GameDate;
  /** Campeonatos do ano em que a equipe tem pilotos, da categoria mais baixa para a mais alta. */
  seasons: Season[];
  events: EventCalendar;
  lastYear: YearResult | null;
  trophies: Trophy[];
  /** Propostas aguardando resposta (as mais antigas expiram quando chegam novas). */
  inbox: PendingEvent[];
  /** Últimas notícias, da mais nova para a mais antiga. */
  news: NewsItem[];
  lastRace: RaceResult | null;
  /** Salário não pago deixa os pilotos desmotivados. */
  unpaid: boolean;
  stats: Stats;
  nextId: number;
}

/** Resumo do que aconteceu durante um avanço longo (ex.: offline). */
export interface AdvanceSummary {
  seconds: number;
  races: number;
  wins: number;
  moneyEarned: number;
  fameEarned: number;
  seasons: number;
  titles: number;
  events: number;
  /** Categoria mais alta conquistada no período por algum piloto, se alguma. */
  unlocked: CategoryId | null;
}
