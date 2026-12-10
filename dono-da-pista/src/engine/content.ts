// Todo o conteúdo e as constantes de balanceamento ficam aqui.
// Para ajustar o ritmo do jogo, mexa só neste arquivo e rode `npm run sim`.

import type { CategoryId, ManagerId, PartId, Rarity } from "./types";

export const COST_GROWTH = 1.15;
/** Níveis em que a contribuição de uma peça/departamento dobra. */
export const MILESTONES = [10, 25, 50, 100, 200, 400];

export const START = {
  money: 30,
  driverSlots: 1,
};

/** Segundos de jogo que dura um dia do calendário (o ano inteiro leva uns 6 minutos). */
export const DAY_SECONDS = 1;

export interface PartDef {
  id: PartId;
  name: string;
  description: string;
  baseCost: number;
  /** Poder adicionado por nível (antes dos marcos). Confiabilidade não soma poder. */
  powerPerLevel: number;
}

export const PARTS: PartDef[] = [
  { id: "motor", name: "Motor", description: "Velocidade em reta", baseCost: 12, powerPerLevel: 3 },
  { id: "pneus", name: "Pneus", description: "Velocidade em curva", baseCost: 8, powerPerLevel: 2 },
  { id: "aero", name: "Aerodinâmica", description: "Estabilidade em alta", baseCost: 10, powerPerLevel: 2.5 },
  { id: "confiabilidade", name: "Confiabilidade", description: "Menos quebras", baseCost: 6, powerPerLevel: 0 },
];

export const CAR_BASE_POWER = 10;
/** Chance de quebrar com confiabilidade 0; cada nível multiplica por DNF_DECAY. */
export const DNF_BASE = 0.12;
export const DNF_DECAY = 0.88;

export const SPONSORSHIP = {
  name: "Escritório de Patrocínio",
  baseCost: 20,
  /** Dinheiro por segundo por nível (antes dos marcos e da fama). */
  incomePerLevel: 0.25,
  /** Quantos segundos de renda o cofre guarda antes de encher. */
  vaultSeconds: 180,
};

export interface ManagerDef {
  id: ManagerId;
  name: string;
  description: string;
  cost: number;
}

export const MANAGERS: ManagerDef[] = [
  { id: "patrocinio", name: "Gerente de Patrocínio", description: "Coleta o cofre do patrocínio sozinho", cost: 300 },
  { id: "oficina", name: "Chefe da Oficina", description: "Compra a melhoria mais barata quando custa até 25% do caixa", cost: 1200 },
];
export const OFFICE_MANAGER_BUDGET = 0.25;

export const DRIVER_SLOT_COSTS = [0, 300, 4000, 60000, 900000, 15000000]; // custo da vaga n (índice = vagas atuais)
export const MAX_DRIVER_SLOTS = 3; // Fase 0: até 3 pilotos

export interface RarityDef {
  id: Rarity;
  name: string;
  statMin: number;
  statMax: number;
  maxLevel: number;
  salaryPerMin: number;
  signingFee: number;
  /** Fama mínima da equipe para o piloto aceitar a proposta. */
  fameRequired: number;
}

export const RARITIES: Record<Rarity, RarityDef> = {
  comum: { id: "comum", name: "Comum", statMin: 20, statMax: 45, maxLevel: 10, salaryPerMin: 1, signingFee: 25, fameRequired: 0 },
  bom: { id: "bom", name: "Bom", statMin: 40, statMax: 65, maxLevel: 20, salaryPerMin: 6, signingFee: 400, fameRequired: 60 },
  estrela: { id: "estrela", name: "Estrela", statMin: 60, statMax: 85, maxLevel: 30, salaryPerMin: 40, signingFee: 6000, fameRequired: 800 },
};

export const SCOUTING = {
  poolSize: 3,
  refreshSeconds: 120,
  /** Chances de raridade, ajustadas pela fama (ver drivers.ts). */
  baseWeights: { comum: 80, bom: 18, estrela: 2 } as Record<Rarity, number>,
};

export const XP_PER_RACE = 10;
export const XP_WIN_BONUS = 15;
export const xpForLevel = (level: number) => Math.round(40 * Math.pow(1.35, level - 1));

export interface CategoryDef {
  id: CategoryId;
  name: string;
  /** Artigo do nome ("o Kart do Bairro", "a Regional"), para os textos da interface. */
  article: "o" | "a";
  /** Etapas por temporada (uma temporada = um ano, de janeiro a dezembro). */
  rounds: number;
  fieldSize: number;
  /** Faixa de desempenho dos adversários. */
  opponentMin: number;
  opponentMax: number;
  /** Prêmio do 1º lugar; as outras posições recebem uma fração (POSITION_PRIZE). */
  firstPrize: number;
  fameMultiplier: number;
}

export const CATEGORIES: CategoryDef[] = [
  { id: "kart", name: "Kart do Bairro", article: "o", rounds: 12, fieldSize: 8, opponentMin: 4, opponentMax: 13, firstPrize: 20, fameMultiplier: 1 },
  { id: "regional", name: "Regional", article: "a", rounds: 8, fieldSize: 8, opponentMin: 40, opponentMax: 95, firstPrize: 200, fameMultiplier: 5 },
  { id: "nacional", name: "Nacional", article: "a", rounds: 6, fieldSize: 10, opponentMin: 350, opponentMax: 800, firstPrize: 2000, fameMultiplier: 25 },
  { id: "continental", name: "Continental", article: "a", rounds: 6, fieldSize: 10, opponentMin: 2200, opponentMax: 5600, firstPrize: 20000, fameMultiplier: 125 },
  { id: "mundial", name: "Mundial", article: "a", rounds: 6, fieldSize: 12, opponentMin: 14000, opponentMax: 34000, firstPrize: 200000, fameMultiplier: 625 },
];

/** Pontos do campeonato por posição de chegada (só quem termina pontua). */
export const CHAMPIONSHIP_POINTS = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1];
/** Quantos primeiros colocados da temporada ganham acesso à categoria seguinte. */
export const PROMOTION_SPOTS = 3;
/** Prêmio de fim de temporada para 1º, 2º e 3º, em múltiplos do prêmio de uma vitória. */
export const SEASON_PRIZE = [8, 4, 2];
/** Fama de fim de temporada para 1º, 2º e 3º (multiplicada pela fama da categoria). */
export const SEASON_FAME = [40, 20, 10];

export const PLAYER_TEAM = "Sua Equipe";

export const DAYS_PER_YEAR = 365;
/** Ano da primeira temporada. */
export const FIRST_YEAR = 2027;
export const MONTHS = [
  "janeiro", "fevereiro", "março", "abril", "maio", "junho",
  "julho", "agosto", "setembro", "outubro", "novembro", "dezembro",
];
export const MONTH_DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

export interface TrackDef {
  id: string;
  name: string;
  city: string;
  category: CategoryId;
  /** Índice do traçado desenhado (src/ui/trackGeometry.ts). */
  layout: number;
}

/** Pistas inventadas, com nomes de cidades reais. O calendário de cada temporada passa por elas. */
export const TRACKS: TrackDef[] = [
  { id: "vila-nova-iguacu", name: "Kartódromo da Vila", city: "Nova Iguaçu", category: "kart", layout: 6 },
  { id: "parque-campinas", name: "Kart Parque", city: "Campinas", category: "kart", layout: 1 },
  { id: "lago-londrina", name: "Pista do Lago", city: "Londrina", category: "kart", layout: 4 },
  { id: "serra-curitiba", name: "Autódromo Serra Azul", city: "Curitiba", category: "regional", layout: 2 },
  { id: "aguas-caxias", name: "Circuito das Águas", city: "Caxias do Sul", category: "regional", layout: 0 },
  { id: "cerrado-goiania", name: "Anel do Cerrado", city: "Goiânia", category: "regional", layout: 7 },
  { id: "orla-salvador", name: "Autódromo da Orla", city: "Salvador", category: "nacional", layout: 5 },
  { id: "ponte-recife", name: "Circuito Ponte Nova", city: "Recife", category: "nacional", layout: 3 },
  { id: "pampa-porto-alegre", name: "Autódromo do Pampa", city: "Porto Alegre", category: "nacional", layout: 1 },
  { id: "rio-buenos-aires", name: "Circuito del Río", city: "Buenos Aires", category: "continental", layout: 6 },
  { id: "andino-santiago", name: "Autódromo Andino", city: "Santiago", category: "continental", layout: 2 },
  { id: "costa-montevideu", name: "Pista Costa Azul", city: "Montevidéu", category: "continental", layout: 4 },
  { id: "tejo-lisboa", name: "Circuito do Tejo", city: "Lisboa", category: "mundial", layout: 7 },
  { id: "neon-toquio", name: "Neon Ring", city: "Tóquio", category: "mundial", layout: 3 },
  { id: "duna-dubai", name: "Anel das Dunas", city: "Dubai", category: "mundial", layout: 5 },
  { id: "serrano-petropolis", name: "Kart Clube Serrano", city: "Petrópolis", category: "kart", layout: 3 },
  { id: "morro-juiz-de-fora", name: "Pista do Morro", city: "Juiz de Fora", category: "kart", layout: 0 },
  { id: "sol-natal", name: "Kartódromo Sol Nascente", city: "Natal", category: "kart", layout: 5 },
  { id: "vale-joinville", name: "Autódromo Vale Verde", city: "Joinville", category: "regional", layout: 4 },
  { id: "ipe-uberlandia", name: "Circuito Ipê Amarelo", city: "Uberlândia", category: "regional", layout: 6 },
  { id: "mantiqueira-sjc", name: "Anel da Mantiqueira", city: "São José dos Campos", category: "regional", layout: 1 },
  { id: "palmeiras-fortaleza", name: "Autódromo das Palmeiras", city: "Fortaleza", category: "nacional", layout: 0 },
  { id: "planalto-brasilia", name: "Circuito do Planalto", city: "Brasília", category: "nacional", layout: 2 },
  { id: "floresta-manaus", name: "Anel da Floresta", city: "Manaus", category: "nacional", layout: 6 },
  { id: "pacifico-lima", name: "Circuito del Pacífico", city: "Lima", category: "continental", layout: 0 },
  { id: "cafe-bogota", name: "Pista del Café", city: "Bogotá", category: "continental", layout: 7 },
  { id: "guarani-assuncao", name: "Autódromo Guaraní", city: "Assunção", category: "continental", layout: 5 },
  { id: "sena-paris", name: "Circuito do Sena", city: "Paris", category: "mundial", layout: 1 },
  { id: "tamisa-londres", name: "Anel do Tâmisa", city: "Londres", category: "mundial", layout: 4 },
  { id: "porto-sydney", name: "Pista do Porto", city: "Sydney", category: "mundial", layout: 6 },
];

/** Fração do prêmio do 1º lugar por posição (posições além da lista recebem a última). */
export const POSITION_PRIZE = [1, 0.6, 0.4, 0.25, 0.15, 0.1, 0.06, 0.03];
/** Fama base por posição. */
export const POSITION_FAME = [10, 6, 4, 2, 1];

/** Equipes rivais inventadas (os rivais de cada temporada saem daqui). */
export const RIVAL_TEAMS = [
  "Rocha Racing", "Escuderia Trovão", "Turbo Pastel", "Velozes do Cerrado", "Óleo Primo Team",
  "Faísca Motorsport", "Galera do Box", "Asfalto Quente", "Pé na Tábua GP", "Curva Fechada",
  "Equipe Relâmpago", "Garagem 47",
];

export const FIRST_NAMES = [
  "Beto", "Duda", "Rafa", "Lia", "Caio", "Nina", "Tito", "Bia", "Juca", "Mel", "Davi", "Zeca",
  "Lara", "Gui", "Tati", "Nando", "Vavá", "Kika", "Leo", "Malu",
];
export const LAST_NAMES = [
  "Ventania", "Acelera", "Faísca", "Boxeiro", "Turbina", "Rodas", "Pistão", "Freios", "Curvas",
  "Escapamento", "Embreagem", "Volante", "Marcha", "Asfalto", "Vácuo",
];

export const OFFLINE = {
  maxHours: 4,
  efficiency: 0.5,
};
