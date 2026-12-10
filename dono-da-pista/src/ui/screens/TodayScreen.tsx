// Tela "Hoje": a data, o relógio, o ano inteiro numa faixa, as próximas corridas e a última corrida.

import { useState } from "react";
import { setPaused } from "../../engine/clock";
import { DAYS_PER_YEAR, MONTHS } from "../../engine/content";
import { categoryDef, categoryIndex, trackDef } from "../../engine/economy";
import { dateLabel, daysToNextRace, seasonDrivers, today } from "../../engine/season";
import type { CategoryId, GameState, RaceResult, Season } from "../../engine/types";
import { act } from "../act";
import { effectText, tone } from "../effects";
import { money, num } from "../format";
import RaceTrack from "../RaceTrack";
import Podium from "../scenes/Podium";

const daysText = (days: number) => (days <= 0 ? "hoje" : days === 1 ? "amanhã" : `daqui a ${days} dias`);
const names = (list: { name: string }[]) => list.map((d) => d.name.split(" ")[0]).join(", ");

function ClockControls({ state }: { state: GameState }) {
  const { paused } = state.clock;
  return (
    <div className="clock">
      <button className={paused ? "buy" : ""} onClick={() => act((s) => setPaused(s, !s.clock.paused))}>
        {paused ? "▶ Rodar" : "⏸ Pausar"}
      </button>
      <small className="muted">
        {state.drivers.length === 0
          ? "Sem pilotos o calendário fica parado."
          : paused
            ? "Jogo pausado: o calendário está parado."
            : "O calendário está andando. Propostas e o fim do ano pausam sozinhos."}
      </small>
    </div>
  );
}

/** O ano numa faixa: meses, corridas de cada campeonato (uma cor por categoria) e os eventos. */
function YearStrip({ state }: { state: GameState }) {
  const day = today(state);
  const pct = (d: number) => `${((d + 0.5) / DAYS_PER_YEAR) * 100}%`;
  return (
    <div className="year-strip">
      <div className="months" aria-hidden>
        {MONTHS.map((m) => (
          <span key={m}>{m.slice(0, 3)}</span>
        ))}
      </div>
      <div className="year-line" aria-hidden>
        <div className="year-fill" style={{ width: pct(day) }} />
        {state.events.days.map((d, i) => (
          <span key={`e${d}`} className={`event-mark ${i < state.events.index ? "done" : ""}`} style={{ left: pct(d) }} />
        ))}
        {state.seasons.map((season) =>
          season.raceDays.map((d, i) => (
            <span
              key={`${season.category}${i}`}
              className={`race-dot cat-${categoryIndex(season.category)} ${i < season.round ? "done" : i === season.round ? "next" : ""}`}
              style={{ left: pct(d) }}
            />
          )),
        )}
        <span className="today" style={{ left: pct(day) }} />
      </div>
      <div className="strip-legend">
        {state.seasons.map((s) => (
          <span key={s.category}>
            <i className={`race-dot cat-${categoryIndex(s.category)}`} /> {categoryDef(s.category).name}
          </span>
        ))}
        <span>
          <i className="event-mark" /> acontecimentos
        </span>
      </div>
    </div>
  );
}

function nextRace(state: GameState): { season: Season; days: number } | null {
  let best: { season: Season; days: number } | null = null;
  for (const season of state.seasons) {
    const days = daysToNextRace(state, season);
    if (days !== null && (!best || days < best.days)) best = { season, days };
  }
  return best;
}

function UpcomingRaces({ state, onOpen }: { state: GameState; onOpen: (c: CategoryId) => void }) {
  if (state.seasons.length === 0) return null;
  return (
    <div className="card">
      <h3>Próximas corridas</h3>
      <ul className="upcoming">
        {state.seasons.map((season) => {
          const days = daysToNextRace(state, season);
          const track = days !== null ? trackDef(season.calendar[season.round], season.category) : null;
          return (
            <li key={season.category}>
              <button className="link-row" onClick={() => onOpen(season.category)}>
                <i className={`race-dot cat-${categoryIndex(season.category)}`} />
                <div>
                  <strong>{categoryDef(season.category).name}</strong>
                  <small className="muted">{names(seasonDrivers(state, season))}</small>
                </div>
                <div className="when">
                  {track ? (
                    <>
                      <strong>{track.city}</strong>
                      <small className="muted">
                        etapa {season.round + 1}/{season.calendar.length} · {dateLabel(season.raceDays[season.round])} · {daysText(days!)}
                      </small>
                    </>
                  ) : (
                    <>
                      <strong>Ano encerrado</strong>
                      <small className="muted">prêmios em 31 de dezembro</small>
                    </>
                  )}
                </div>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function LastRace({ race }: { race: RaceResult | null }) {
  const [finishedId, setFinishedId] = useState<number | null>(null);
  const done = race !== null && finishedId === race.id;
  const mine = race?.entries.filter((e) => e.isPlayer) ?? [];
  const top3 = race?.entries.filter((e) => !e.dnf).slice(0, 3) ?? [];
  const teamOnPodium = top3.some((e) => e.isPlayer);
  return (
    <div className="card">
      <div className="card-head">
        <div>
          <h3>{race ? `${trackDef(race.trackId, race.category).city} · etapa ${race.round}/${race.rounds}` : "Última corrida"}</h3>
          {race && (
            <small className="muted">
              {categoryDef(race.category).name} · {dateLabel(race.day)} de {race.year}
            </small>
          )}
        </div>
        {race && done && (
          <span className="badge prize">
            +{money(race.totalPrize)} · +{num(race.totalFame)} fama
          </span>
        )}
      </div>
      <RaceTrack race={race} onFinished={setFinishedId} />
      {race && done && (
        <div className="race-finish">
          <Podium places={top3} confetti={teamOnPodium} key={race.id} />
          <ul className="results">
            {mine.map((e) => (
              <li key={e.driverId}>
                <strong>{e.dnf ? "Abandonou" : `${e.position}º lugar`}</strong> {e.name}
                <span className="muted">{e.dnf ? "quebrou o carro · 0 pts" : `+${e.points} pts · ${money(e.prize)} · ${num(e.fame)} fama`}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export default function TodayScreen({ state, onOpenChampionship, onOpenNews }: { state: GameState; onOpenChampionship: (c: CategoryId) => void; onOpenNews: () => void }) {
  const day = today(state);
  const next = nextRace(state);
  const daysToEnd = DAYS_PER_YEAR - 1 - day;
  const news = state.news.slice(0, 4);

  return (
    <div className="screen-grid">
      <div className="screen-col">
        <div className="card">
          <div className="calendar-today">
            <div className="date-big">
              <small>Hoje</small>
              <strong>{dateLabel(day)}</strong>
              <small>Temporada {state.date.year}</small>
            </div>
            <div className="next-race">
              {next ? (
                <>
                  <small>Próxima corrida · {categoryDef(next.season.category).name}</small>
                  <strong>{trackDef(next.season.calendar[next.season.round], next.season.category).city}</strong>
                  <small>
                    {dateLabel(next.season.raceDays[next.season.round])} · {daysText(next.days)}
                  </small>
                </>
              ) : state.seasons.length > 0 ? (
                <>
                  <small>Todas as etapas disputadas</small>
                  <strong>Prêmios do ano</strong>
                  <small>31 de dezembro · {daysText(daysToEnd)}</small>
                </>
              ) : (
                <>
                  <small>Nenhum piloto na equipe</small>
                  <strong>Contrate alguém</strong>
                  <small>na tela Pilotos</small>
                </>
              )}
            </div>
          </div>
          <YearStrip state={state} />
          <ClockControls state={state} />
        </div>
        <UpcomingRaces state={state} onOpen={onOpenChampionship} />
        {news.length > 0 && (
          <div className="card">
            <div className="card-head">
              <h3>Notícias</h3>
              <button className="ghost" onClick={onOpenNews}>
                Ver todas
              </button>
            </div>
            <ul className="news">
              {news.map((n) => (
                <li key={n.id}>
                  <div>
                    <strong>{n.title}</strong>
                    <small className="muted">
                      {dateLabel(n.day)} · {n.text}
                    </small>
                  </div>
                  <span className={`effect ${tone(n.effect)}`}>{effectText(n.effect)}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
      <div className="screen-col">
        <LastRace race={state.lastRace} />
      </div>
    </div>
  );
}
