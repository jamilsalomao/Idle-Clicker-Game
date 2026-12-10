// Eventos do mês: entre uma corrida e outra acontecem notícias (efeito na hora) e
// chegam propostas (o jogador decide). Marcas, canais e equipes são todos inventados.

import { DAYS_PER_YEAR, MONTH_DAYS, RIVAL_TEAMS } from "./content";
import { gainXp, newId } from "./drivers";
import { categoryDef, topCategory } from "./economy";
import { removeDriver } from "./season";
import { pick, random, randInt } from "./rng";
import type { CategoryId, Driver, EventEffect, GameState, PendingChoice } from "./types";

/** Eventos por mês, em média. */
export const EVENTS_PER_MONTH = 1.5;
/** Propostas esperando resposta; quando chega mais uma, a mais antiga é recusada. */
export const INBOX_LIMIT = 3;
export const NEWS_LIMIT = 15;

const BRANDS = ["Refri Tchan", "Pneus Gaúcho", "Óleo Brilho", "Banco Capivara", "Açaí Turbo", "Lojas Vrum", "Café Largada", "Seguros Tranquilo"];
const MEDIA = ["TV Pista Livre", "Canal Acelera", "Rádio Box 98", "Portal Volta Rápida", "Revista Curva"];

/** Valores em unidades: dinheiro em prêmios de vitória da categoria; fama em fama de uma vitória. */
interface Outcome {
  weight: number;
  text: string;
  money?: number;
  fame?: number;
  xp?: number;
  loseDriver?: boolean;
}

interface Choice {
  label: string;
  outcomes: Outcome[];
}

interface EventDef {
  id: string;
  title: string;
  text: string;
  weight: number;
  /** Precisa de pelo menos esse número de pilotos na equipe. */
  minDrivers?: number;
  /** Notícia: acontece sozinha, sorteando um dos resultados. */
  outcomes?: Outcome[];
  /** Proposta: o jogador escolhe. A última opção é a resposta padrão se ele não decidir. */
  choices?: Choice[];
}

const NOTHING: Outcome = { weight: 1, text: "Fica para a próxima." };

export const EVENTS: EventDef[] = [
  // ---------- Notícias ----------
  { id: "fa-clube", title: "Fã-clube novo", text: "Torcedores criaram um fã-clube de {piloto}.", weight: 3, minDrivers: 1, outcomes: [{ weight: 1, text: "A equipe ficou mais conhecida.", fame: 0.6 }] },
  { id: "materia", title: "Matéria no {midia}", text: "O {midia} fez uma matéria sobre a evolução da equipe.", weight: 3, outcomes: [{ weight: 1, text: "Mais gente conhece a equipe agora.", fame: 1 }] },
  { id: "bonus", title: "Bônus do patrocinador", text: "A {marca} gostou da exposição e mandou um bônus.", weight: 3, outcomes: [{ weight: 1, text: "Dinheiro extra no caixa.", money: 1 }] },
  { id: "multa", title: "Multa da federação", text: "A federação multou a equipe por atraso na vistoria do carro.", weight: 2, outcomes: [{ weight: 1, text: "A multa foi paga.", money: -0.6 }] },
  { id: "pneus", title: "Lote de pneus com defeito", text: "Um lote de pneus chegou com defeito e precisou ser trocado.", weight: 2, outcomes: [{ weight: 1, text: "Pneus novos comprados às pressas.", money: -0.8 }] },
  { id: "polemica", title: "Polêmica nas redes", text: "Um vídeo de {piloto} reclamando do carro viralizou.", weight: 2, minDrivers: 1, outcomes: [{ weight: 1, text: "A imagem da equipe sofreu um pouco.", fame: -0.7 }] },
  { id: "treino", title: "Treino rendeu", text: "{piloto} passou o dia inteiro treinando no kartódromo.", weight: 2, minDrivers: 1, outcomes: [{ weight: 1, text: "O piloto ganhou experiência.", xp: 25 }] },

  // ---------- Propostas ----------
  {
    id: "entrevista",
    title: "{midia} quer uma entrevista",
    text: "O {midia} quer entrevistar {piloto} no programa de domingo.",
    weight: 3,
    minDrivers: 1,
    choices: [
      {
        label: "Aceitar",
        outcomes: [
          { weight: 7, text: "A entrevista foi um sucesso.", fame: 2 },
          { weight: 3, text: "{piloto} falou demais e virou meme.", fame: -1 },
        ],
      },
      { label: "Recusar", outcomes: [{ weight: 1, text: "A equipe preferiu ficar quieta." }] },
    ],
  },
  {
    id: "patrocinio",
    title: "A {marca} quer patrocinar",
    text: "A {marca} quer estampar a marca no carro até o fim do ano.",
    weight: 3,
    choices: [
      {
        label: "Assinar",
        outcomes: [
          { weight: 4, text: "Contrato assinado e dinheiro no caixa.", money: 3 },
          { weight: 1, text: "Dinheiro no caixa, mas a {marca} se meteu num escândalo.", money: 3, fame: -1.5 },
        ],
      },
      { label: "Recusar", outcomes: [{ weight: 1, text: "A equipe recusou o contrato." }] },
    ],
  },
  {
    id: "beneficente",
    title: "Corrida beneficente",
    text: "Convidaram a equipe para uma corrida beneficente. A inscrição tem um custo.",
    weight: 2,
    choices: [
      { label: "Participar", outcomes: [{ weight: 1, text: "A torcida adorou a atitude da equipe.", money: -1, fame: 2.5 }] },
      { label: "Não participar", outcomes: [NOTHING] },
    ],
  },
  {
    id: "simulador",
    title: "Simulador de última geração",
    text: "Uma empresa oferece um dia de simulador profissional para {piloto}.",
    weight: 2,
    minDrivers: 1,
    choices: [
      { label: "Pagar o treino", outcomes: [{ weight: 1, text: "{piloto} voltou mais rápido.", money: -1.5, xp: 80 }] },
      { label: "Dispensar", outcomes: [NOTHING] },
    ],
  },
  {
    id: "festa",
    title: "Encontro com os fãs",
    text: "Os fãs pediram uma tarde de autógrafos com {piloto}.",
    weight: 2,
    minDrivers: 1,
    choices: [
      { label: "Fazer a festa", outcomes: [{ weight: 1, text: "Fila dobrando o quarteirão.", money: -0.5, fame: 1.5 }] },
      { label: "Deixar para depois", outcomes: [NOTHING] },
    ],
  },
  {
    id: "proposta-piloto",
    title: "{equipe} quer {piloto}",
    text: "A {equipe} oferece uma bolada para levar {piloto} para a equipe deles.",
    weight: 1,
    minDrivers: 2,
    choices: [
      { label: "Vender o piloto", outcomes: [{ weight: 1, text: "{piloto} foi vendido para a {equipe}.", money: 6, loseDriver: true }] },
      {
        label: "Recusar",
        outcomes: [
          { weight: 1, text: "{piloto} ficou feliz com a confiança da equipe.", fame: 0.5 },
          { weight: 1, text: "A {equipe} vai tentar de novo outro dia." },
        ],
      },
    ],
  },
];

// ---------- Calendário de eventos ----------

/** Dias dos eventos do ano: espalhados pelos meses, longe dos dias de corrida dos campeonatos. */
export function buildEventDays(state: GameState): number[] {
  const raceDays = state.seasons.flatMap((s) => s.raceDays);
  const days = new Set<number>();
  let monthStart = 0;
  for (const length of MONTH_DAYS) {
    const count = Math.floor(EVENTS_PER_MONTH) + (random(state) < EVENTS_PER_MONTH % 1 ? 1 : 0);
    for (let i = 0; i < count; i++) {
      for (let attempt = 0; attempt < 10; attempt++) {
        const day = monthStart + randInt(state, 1, length - 2);
        if (!days.has(day) && raceDays.every((r) => Math.abs(r - day) > 2)) {
          days.add(day);
          break;
        }
      }
    }
    monthStart += length;
  }
  return [...days].filter((d) => d < DAYS_PER_YEAR).sort((a, b) => a - b);
}

// ---------- Disparo e resolução ----------

/** Valores na escala da categoria: a do piloto do evento ou, sem piloto, a mais alta da equipe. */
function units(category: CategoryId) {
  const cat = categoryDef(category);
  return { money: cat.firstPrize, fame: 10 * cat.fameMultiplier };
}

function fill(text: string, vars: Record<string, string>): string {
  return text.replace(/\{(\w+)\}/g, (_, key: string) => vars[key] ?? key);
}

function toEffect(category: CategoryId, o: Outcome): EventEffect {
  const u = units(category);
  return {
    money: Math.round((o.money ?? 0) * u.money * 100) / 100,
    fame: Math.round((o.fame ?? 0) * u.fame * 100) / 100,
    xp: o.xp ?? 0,
    loseDriver: o.loseDriver ?? false,
  };
}

function chooseOutcome(state: GameState, outcomes: Outcome[]): Outcome {
  const total = outcomes.reduce((sum, o) => sum + o.weight, 0);
  let roll = random(state) * total;
  for (const o of outcomes) {
    roll -= o.weight;
    if (roll < 0) return o;
  }
  return outcomes[outcomes.length - 1];
}

function applyEffect(state: GameState, effect: EventEffect, driver: Driver | undefined): void {
  // Dinheiro e fama nunca ficam negativos por causa de um evento.
  state.money = Math.max(0, state.money + effect.money);
  if (effect.money > 0) state.stats.totalEarned += effect.money;
  state.fame = Math.max(0, state.fame + effect.fame);
  if (driver && effect.xp > 0) gainXp(driver, effect.xp);
  if (driver && effect.loseDriver) removeDriver(state, driver.id);
}

function addNews(state: GameState, title: string, text: string, effect: EventEffect, day: number, proposal = false): void {
  state.news.unshift({ id: newId(state, "n"), year: state.date.year, day, title, text, effect, ...(proposal ? { proposal } : {}) });
  state.news.length = Math.min(state.news.length, NEWS_LIMIT);
}

/** Dispara o próximo evento do calendário. */
export function fireEvent(state: GameState, day: number): void {
  const pool = EVENTS.filter((e) => state.drivers.length >= (e.minDrivers ?? 0));
  const def = pickWeighted(state, pool);
  const picked = state.drivers.length > 0 ? pick(state, state.drivers) : undefined;
  // Só eventos que falam de um piloto ficam ligados a ele (e usam a escala da categoria dele).
  const driver = `${def.title} ${def.text}`.includes("{piloto}") ? picked : undefined;
  const category = driver?.category ?? topCategory(state);
  const vars: Record<string, string> = {
    piloto: driver?.name ?? picked?.name ?? "o piloto",
    marca: pick(state, BRANDS),
    midia: pick(state, MEDIA),
    equipe: pick(state, RIVAL_TEAMS),
  };

  if (def.outcomes) {
    const outcome = chooseOutcome(state, def.outcomes);
    const effect = toEffect(category, outcome);
    applyEffect(state, effect, driver);
    addNews(state, fill(def.title, vars), `${fill(def.text, vars)} ${fill(outcome.text, vars)}`, effect, day);
    return;
  }

  const choices: PendingChoice[] = def.choices!.map((c) => {
    const total = c.outcomes.reduce((sum, o) => sum + o.weight, 0);
    return { label: c.label, outcomes: c.outcomes.map((o) => ({ chance: o.weight / total, effect: toEffect(category, o) })) };
  });
  state.inbox.push({
    id: newId(state, "e"),
    defId: def.id,
    year: state.date.year,
    day,
    title: fill(def.title, vars),
    text: fill(def.text, vars),
    driverId: driver?.id ?? null,
    vars,
    choices,
  });
  // Caixa cheia: a proposta mais antiga recebe a resposta padrão (a última opção).
  while (state.inbox.length > INBOX_LIMIT) {
    const oldest = state.inbox[0];
    resolveEvent(state, oldest.id, oldest.choices.length - 1, "Sem resposta da equipe: ");
  }
}

function pickWeighted(state: GameState, defs: EventDef[]): EventDef {
  const total = defs.reduce((sum, d) => sum + d.weight, 0);
  let roll = random(state) * total;
  for (const d of defs) {
    roll -= d.weight;
    if (roll < 0) return d;
  }
  return defs[defs.length - 1];
}

/** Responde uma proposta. Devolve false se ela não existe mais. */
export function resolveEvent(state: GameState, eventId: string, choiceIndex: number, prefix = ""): boolean {
  const index = state.inbox.findIndex((e) => e.id === eventId);
  if (index < 0) return false;
  const event = state.inbox[index];
  state.inbox.splice(index, 1);
  const def = EVENTS.find((e) => e.id === event.defId);
  const choice = def?.choices?.[choiceIndex];
  if (!def || !choice) return false;

  // Sorteia pelo que foi mostrado na proposta, com os valores da época em que ela chegou.
  const shown = event.choices[choiceIndex].outcomes;
  let roll = random(state);
  let picked = shown.length - 1;
  for (let i = 0; i < shown.length; i++) {
    roll -= shown[i].chance;
    if (roll < 0) {
      picked = i;
      break;
    }
  }
  const outcome = choice.outcomes[picked];
  const effect = shown[picked].effect;
  const driver = state.drivers.find((d) => d.id === event.driverId);
  if (effect.loseDriver && (!driver || state.drivers.length <= 1)) {
    const why = driver ? "A equipe não pode ficar sem piloto, então o negócio foi cancelado." : "O piloto já não está na equipe.";
    addNews(state, event.title, `${prefix}${why}`, { money: 0, fame: 0, xp: 0, loseDriver: false }, event.day, !prefix);
    return true;
  }
  applyEffect(state, effect, driver);
  addNews(state, event.title, `${prefix}${choice.label}. ${fill(outcome.text, event.vars)}`, effect, event.day, !prefix);
  return true;
}
