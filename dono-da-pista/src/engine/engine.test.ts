import { describe, expect, it } from "vitest";
import { buyPart, buySlot, fireDriver, hireCandidate, setDriverCategory } from "./actions";
import { CATEGORIES, CHAMPIONSHIP_POINTS, DAY_SECONDS, FIRST_YEAR, OFFLINE } from "./content";
import { carPower, levelCost, milestoneMultiplier, tracksFor } from "./economy";
import { setPaused } from "./clock";
import { EVENTS, fireEvent, INBOX_LIMIT, resolveEvent } from "./events";
import { runRace } from "./race";
import { applyOffline, deserialize, SAVE_KEY, serialize } from "./save";
import { dateLabel, seasonFor, yearSeconds } from "./season";
import { newGame } from "./state";
import { advance } from "./tick";
import type { GameState } from "./types";

/** Partida com dinheiro e fama de sobra e um segundo piloto contratado. */
function twoDrivers(seed: number): GameState {
  const s = newGame(seed);
  s.money = 1e9;
  s.fame = 1e9;
  buySlot(s);
  hireCandidate(s, s.candidates[0].id);
  return s;
}

const kart = (s: GameState) => seasonFor(s, "kart")!;

describe("economia", () => {
  it("custo cresce 15% por nível", () => {
    expect(levelCost(100, 0)).toBe(100);
    expect(levelCost(100, 1)).toBe(115);
    expect(levelCost(100, 10)).toBe(Math.ceil(100 * 1.15 ** 10));
  });

  it("marcos dobram a contribuição", () => {
    expect(milestoneMultiplier(9)).toBe(1);
    expect(milestoneMultiplier(10)).toBe(2);
    expect(milestoneMultiplier(25)).toBe(4);
  });
});

describe("corrida", () => {
  it("é determinística para a mesma semente", () => {
    const a = newGame(42);
    const b = structuredClone(a);
    expect(runRace(a, kart(a))).toEqual(runRace(b, kart(b)));
  });

  it("o calendário usa todas as pistas da categoria, sem repetir pista em etapas seguidas", () => {
    const { calendar } = kart(newGame(13));
    expect(calendar).toHaveLength(CATEGORIES[0].rounds);
    for (const id of calendar) expect(tracksFor("kart").map((t) => t.id)).toContain(id);
    expect(new Set(calendar).size).toBe(tracksFor("kart").length);
    for (let i = 1; i < calendar.length; i++) expect(calendar[i]).not.toBe(calendar[i - 1]);
  });

  it("dá posições únicas e prêmio só a quem termina", () => {
    const s = newGame(7);
    for (let i = 0; i < CATEGORIES[0].rounds; i++) {
      const r = runRace(s, kart(s));
      expect(r.entries.map((e) => e.position)).toEqual(r.entries.map((_, i) => i + 1));
      for (const e of r.entries) {
        if (e.dnf || !e.isPlayer) expect(e.prize).toBe(0);
      }
    }
  });
});

describe("tempo", () => {
  it("salário nunca deixa o caixa negativo", () => {
    const s = newGame(1);
    s.money = 0;
    s.drivers[0].salaryPerMin = 1_000_000;
    advance(s, 600);
    expect(s.money).toBeGreaterThanOrEqual(0);
    expect(s.unpaid).toBe(true);
  });

  it("um ano tem todas as etapas e depois começa o ano seguinte", () => {
    const s = newGame(3);
    advance(s, yearSeconds() - 1);
    expect(s.stats.races).toBe(CATEGORIES[0].rounds);
    expect(s.date.year).toBe(FIRST_YEAR);
    advance(s, 2);
    expect(s.date.year).toBe(FIRST_YEAR + 1);
    expect(s.lastYear!.year).toBe(FIRST_YEAR);
    expect(kart(s).year).toBe(FIRST_YEAR + 1);
    expect(kart(s).round).toBe(0);
  });

  it("as etapas caem em datas crescentes dentro do ano", () => {
    const { raceDays } = kart(newGame(4));
    expect(raceDays).toEqual([...raceDays].sort((a, b) => a - b));
    expect(raceDays[0]).toBeGreaterThan(0);
    expect(raceDays[raceDays.length - 1]).toBeLessThan(365);
  });

  it("sem piloto o calendário fica parado", () => {
    const s = newGame(8);
    fireDriver(s, s.drivers[0].id);
    advance(s, 100);
    expect(s.date.time).toBe(0);
    expect(s.seasons).toHaveLength(0);
  });

  it("datas em português", () => {
    expect(dateLabel(0)).toBe("1 de janeiro");
    expect(dateLabel(59)).toBe("1 de março");
    expect(dateLabel(364)).toBe("31 de dezembro");
  });
});

describe("carreira de cada piloto", () => {
  it("contratar exige vaga livre", () => {
    const s = newGame(5);
    s.money = 1e9;
    s.fame = 1e9;
    expect(hireCandidate(s, s.candidates[0].id).ok).toBe(false);
    expect(buySlot(s).ok).toBe(true);
    expect(hireCandidate(s, s.candidates[0].id).ok).toBe(true);
    expect(s.drivers).toHaveLength(2);
  });

  it("piloto novo começa no kart com carro zerado, mesmo com o outro mais adiantado", () => {
    const s = newGame(60);
    s.money = 1e9;
    s.fame = 1e9;
    const first = s.drivers[0];
    first.maxCategory = 2;
    first.car.motor = 40;
    setDriverCategory(s, first.id, "nacional");
    buySlot(s);
    hireCandidate(s, s.candidates[0].id);
    const rookie = s.drivers[1];
    expect(rookie.category).toBe("kart");
    expect(rookie.maxCategory).toBe(0);
    expect(Object.values(rookie.car)).toEqual([0, 0, 0, 0]);
    expect(s.seasons.map((x) => x.category)).toEqual(["kart", "nacional"]);
  });

  it("melhorar o carro de um piloto não mexe no carro do outro", () => {
    const s = twoDrivers(61);
    const [a, b] = s.drivers;
    expect(buyPart(s, a.id, "motor").ok).toBe(true);
    expect(a.car.motor).toBe(1);
    expect(b.car.motor).toBe(0);
    expect(carPower(a.car)).toBeGreaterThan(carPower(b.car));
  });

  it("pilotos na mesma categoria disputam o mesmo campeonato", () => {
    const s = twoDrivers(62);
    expect(s.seasons).toHaveLength(1);
    const r = runRace(s, kart(s));
    expect(r.entries.filter((e) => e.isPlayer)).toHaveLength(2);
  });

  it("pilotos em categorias diferentes correm campeonatos separados no mesmo ano", () => {
    const s = twoDrivers(63);
    s.drivers[0].maxCategory = 1;
    setDriverCategory(s, s.drivers[0].id, "regional");
    advance(s, yearSeconds() - 1);
    expect(s.stats.races).toBe(CATEGORIES[0].rounds + CATEGORIES[1].rounds);
  });

  it("categoria só libera para o piloto que conquistou o acesso", () => {
    const s = twoDrivers(64);
    const [a, b] = s.drivers;
    a.maxCategory = 1;
    expect(setDriverCategory(s, b.id, "regional").ok).toBe(false);
    expect(setDriverCategory(s, a.id, "regional").ok).toBe(true);
    expect(seasonFor(s, "regional")!.rivals).toHaveLength(CATEGORIES[1].fieldSize - 1);
  });

  it("quem entra com o ano andando encontra as etapas passadas já disputadas pelos rivais", () => {
    const s = newGame(65);
    advance(s, 200 * DAY_SECONDS);
    s.money = 1e9;
    s.fame = 1e9;
    s.drivers[0].maxCategory = 1;
    setDriverCategory(s, s.drivers[0].id, "regional");
    const season = seasonFor(s, "regional")!;
    expect(season.round).toBeGreaterThan(0);
    expect(season.playerResults.every((r) => r === 0)).toBe(true);
    expect(season.standings.find((r) => r.isPlayer)!.points).toBe(0);
    expect(season.standings.some((r) => !r.isPlayer && r.points > 0)).toBe(true);
    expect(seasonFor(s, "kart")).toBeUndefined();
  });

  it("dispensar o piloto tira ele do campeonato", () => {
    const s = twoDrivers(66);
    fireDriver(s, s.drivers[1].id);
    expect(kart(s).standings.filter((r) => r.isPlayer)).toHaveLength(1);
  });
});

describe("campeonato", () => {
  it("cada etapa distribui os pontos da tabela entre quem terminou", () => {
    const s = newGame(21);
    for (let i = 0; i < CATEGORIES[0].rounds; i++) {
      const r = runRace(s, kart(s));
      const finishers = r.entries.filter((e) => !e.dnf).length;
      const expected = CHAMPIONSHIP_POINTS.slice(0, finishers).reduce((a, b) => a + b, 0);
      expect(r.entries.reduce((sum, e) => sum + e.points, 0)).toBe(expected);
    }
    const total = kart(s).standings.reduce((sum, r) => sum + r.points, 0);
    expect(total).toBeGreaterThan(0);
  });

  it("os rivais são os mesmos o ano inteiro", () => {
    const s = newGame(22);
    const rivals = kart(s).rivals.map((r) => r.name).sort();
    for (let i = 0; i < 3; i++) {
      const names = runRace(s, kart(s)).entries.filter((e) => !e.isPlayer).map((e) => e.name).sort();
      expect(names).toEqual(rivals);
    }
  });

  it("campeão leva troféu, prêmio, prêmios do ano e acesso (só ele)", () => {
    const s = newGame(23);
    s.drivers[0].car.motor = 200; // carro muito acima dos rivais
    const moneyBefore = s.money;
    advance(s, yearSeconds() + 1);
    const last = s.lastYear!.results[0];
    expect(last.team[0].position).toBe(1);
    expect(last.team[0].qualifiedFor).toBe("regional");
    expect(s.drivers[0].maxCategory).toBe(1);
    expect(s.drivers[0].category).toBe("kart");
    expect(s.trophies).toEqual([expect.objectContaining({ position: 1, category: "kart" })]);
    expect(s.money).toBeGreaterThan(moneyBefore + last.team[0].prize - 1);
    expect(last.awards.find((a) => a.title === "Campeão")?.isPlayer).toBe(true);
  });

  it("fora do top 3 não há acesso", () => {
    const s = newGame(24);
    for (const r of kart(s).rivals) r.rating = 1e6;
    advance(s, yearSeconds() + 1);
    expect(s.lastYear!.results[0].team[0].qualifiedFor).toBeNull();
    expect(s.drivers[0].maxCategory).toBe(0);
    expect(s.trophies).toHaveLength(0);
  });
});

describe("salvamento e offline", () => {
  it("salvar e carregar devolve o mesmo estado", () => {
    const s = newGame(9);
    advance(s, 120);
    const loaded = deserialize(serialize(s, 1000));
    expect(loaded?.state).toEqual(s);
    expect(loaded?.savedAt).toBe(1000);
  });

  it("save v1 é convertido até a versão atual, com acesso pela fama", () => {
    const g = newGame(30);
    const { date: _d, seasons: _s, events: _e, lastYear: _l, trophies: _t, clock: _c, inbox: _i, news: _n, ...rest } = g;
    const v1 = { ...rest, version: 1, fame: 3000, raceTimer: 12, category: "kart", parts: { motor: 3, pneus: 0, aero: 0, confiabilidade: 0 } };
    const loaded = deserialize(JSON.stringify({ savedAt: 1, state: v1 }))!.state;
    expect(loaded.version).toBe(4);
    expect(loaded.clock).toEqual({ paused: false });
    expect(loaded.drivers[0].maxCategory).toBe(2);
    expect(loaded.drivers[0].car.motor).toBe(3);
    expect(loaded.seasons[0].category).toBe("kart");
    expect(loaded.seasons[0].standings.some((r) => r.isPlayer)).toBe(true);
    expect(loaded.events.days.length).toBeGreaterThan(0);
    expect(SAVE_KEY).toBe("dono-da-pista-save");
  });

  it("save v3: o piloto principal fica com o carro e a categoria; os outros recomeçam no kart", () => {
    const g = twoDrivers(31);
    const [main, other] = g.drivers;
    const season = { ...kart(g), category: "regional", number: 2, time: 100, eventDays: g.events.days, eventIndex: 4 };
    season.standings = season.standings.map((r) => (r.id === main.id ? { ...r, points: 30 } : r));
    const drivers = g.drivers.map(({ category: _c, maxCategory: _m, car: _car, ...d }) => d);
    const { date: _d, seasons: _s, events: _e, lastYear: _l, ...rest } = g;
    const v3 = { ...rest, drivers, version: 3, parts: { motor: 9, pneus: 2, aero: 1, confiabilidade: 4 }, category: "regional", maxCategory: 1, season, lastSeason: null };
    const loaded = deserialize(JSON.stringify({ savedAt: 1, state: v3 }))!.state;
    const a = loaded.drivers.find((d) => d.id === main.id)!;
    const b = loaded.drivers.find((d) => d.id === other.id)!;
    expect(loaded.version).toBe(4);
    expect(loaded.date.time).toBe(100 * DAY_SECONDS); // dia 100 da Regional (1 s por dia na v3)
    expect(a).toMatchObject({ category: "regional", maxCategory: 1, car: { motor: 9, pneus: 2, aero: 1, confiabilidade: 4 } });
    expect(b).toMatchObject({ category: "kart", maxCategory: 0, car: { motor: 0, pneus: 0, aero: 0, confiabilidade: 0 } });
    expect(loaded.seasons.map((x) => x.category)).toEqual(["kart", "regional"]);
    expect(seasonFor(loaded, "regional")!.standings.find((r) => r.id === main.id)!.points).toBe(30);
    expect(loaded.events).toEqual({ days: g.events.days, index: 4 });
  });

  it("save corrompido é ignorado", () => {
    expect(deserialize("{lixo")).toBeNull();
    expect(deserialize(null)).toBeNull();
  });

  it("offline respeita o limite de horas e a eficiência", () => {
    const s = newGame(11);
    const report = applyOffline(s, 0, 24 * 3600 * 1000)!;
    expect(report.awaySeconds).toBe(24 * 3600);
    expect(report.seconds).toBe(OFFLINE.maxHours * 3600 * OFFLINE.efficiency);
  });

  it("menos de 10 segundos fora não conta", () => {
    expect(applyOffline(newGame(1), 0, 5000)).toBeNull();
  });
});

describe("relógio", () => {
  it("com o jogo fechado o tempo anda mesmo se estava pausado, e a pausa é desfeita", () => {
    const s = newGame(43);
    setPaused(s, true);
    const report = applyOffline(s, 0, 3600 * 1000)!;
    expect(report.races).toBeGreaterThan(0);
    const loaded = deserialize(serialize(s, 1000))!;
    expect(loaded.state.clock.paused).toBe(false);
  });
});

describe("eventos do mês", () => {
  it("o ano tem eventos espalhados, fora dos dias de corrida", () => {
    const s = newGame(50);
    const { raceDays } = kart(s);
    expect(s.events.days.length).toBeGreaterThanOrEqual(12);
    for (const d of s.events.days) for (const r of raceDays) expect(Math.abs(d - r)).toBeGreaterThan(2);
  });

  it("um ano inteiro dispara todos os eventos do calendário", () => {
    const s = newGame(51);
    const total = s.events.days.length;
    advance(s, yearSeconds() - 1);
    expect(s.stats.events).toBe(total);
    expect(s.news.length + s.inbox.length).toBeGreaterThan(0);
  });

  it("a caixa de propostas não passa do limite: a mais antiga recebe a resposta padrão", () => {
    const s = newGame(52);
    for (let i = 0; i < 60; i++) fireEvent(s, 10);
    expect(s.inbox.length).toBeLessThanOrEqual(INBOX_LIMIT);
    expect(s.news.some((n) => n.text.startsWith("Sem resposta da equipe"))).toBe(true);
  });

  it("responder aplica o efeito mostrado e vira notícia", () => {
    const s = newGame(53);
    while (!s.inbox.some((e) => e.defId === "beneficente")) fireEvent(s, 10);
    s.money = 1000;
    const event = s.inbox.find((e) => e.defId === "beneficente")!;
    const cost = event.choices[0].outcomes[0].effect;
    const fameBefore = s.fame;
    expect(resolveEvent(s, event.id, 0)).toBe(true);
    expect(s.money).toBeCloseTo(1000 + cost.money, 6);
    expect(s.fame).toBeCloseTo(fameBefore + cost.fame, 6);
    expect(s.inbox.find((e) => e.id === event.id)).toBeUndefined();
    expect(s.news[0].title).toBe(event.title);
  });

  it("vender o piloto tira ele da equipe e do campeonato", () => {
    const s = twoDrivers(56);
    while (!s.inbox.some((e) => e.defId === "proposta-piloto")) fireEvent(s, 10);
    const event = s.inbox.find((e) => e.defId === "proposta-piloto")!;
    resolveEvent(s, event.id, 0);
    expect(s.drivers.map((d) => d.id)).not.toContain(event.driverId);
    expect(kart(s).standings.some((r) => r.id === event.driverId)).toBe(false);
  });

  it("vender o único piloto é cancelado", () => {
    const s = twoDrivers(54);
    while (!s.inbox.some((e) => e.defId === "proposta-piloto")) fireEvent(s, 10);
    const event = s.inbox.find((e) => e.defId === "proposta-piloto")!;
    s.drivers = s.drivers.filter((d) => d.id === event.driverId);
    resolveEvent(s, event.id, 0);
    expect(s.drivers).toHaveLength(1);
  });

  it("dinheiro e fama nunca ficam negativos por um evento", () => {
    const s = newGame(55);
    s.money = 0;
    s.fame = 0;
    for (let i = 0; i < 200; i++) fireEvent(s, 10);
    expect(s.money).toBeGreaterThanOrEqual(0);
    expect(s.fame).toBeGreaterThanOrEqual(0);
  });

  it("todo evento tem título e resultados", () => {
    for (const e of EVENTS) expect((e.outcomes ?? e.choices ?? []).length).toBeGreaterThan(0);
  });
});
