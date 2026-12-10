// Tela "Campeonatos": um campeonato por categoria em que a equipe tem piloto, e a sala de troféus.

import { CATEGORIES, PROMOTION_SPOTS, SEASON_PRIZE } from "../../engine/content";
import { categoryDef, categoryIndex, trackDef } from "../../engine/economy";
import { dateLabel, seasonDrivers, sortStandings, today } from "../../engine/season";
import type { CategoryId, GameState, Season } from "../../engine/types";
import { money } from "../format";

const MEDAL = ["🏆", "🥈", "🥉"];

function Calendar({ state, season }: { state: GameState; season: Season }) {
  const day = today(state);
  return (
    <ol className="calendar">
      {season.calendar.map((id, i) => {
        const track = trackDef(id, season.category);
        const status = i < season.round ? "done" : i === season.round ? "next" : "";
        const result = season.playerResults[i];
        const daysLeft = season.raceDays[i] - day;
        const note =
          status === "done"
            ? result === 0
              ? "antes da equipe chegar"
              : result
                ? `${result}º lugar`
                : "sem chegada"
            : status === "next"
              ? daysLeft <= 0
                ? "hoje"
                : `próxima · em ${daysLeft} ${daysLeft === 1 ? "dia" : "dias"}`
              : "";
        return (
          <li key={`${id}-${i}`} className={`${status} ${result === 0 ? "absent" : ""}`}>
            <span className="round">{status === "done" ? "✓" : i + 1}</span>
            <span className="city">{track.city}</span>
            <small>
              {dateLabel(season.raceDays[i])}
              {note && <b className={`note ${status === "done" && result && result <= 3 ? "podium" : ""}`}> · {note}</b>}
            </small>
          </li>
        );
      })}
    </ol>
  );
}

export default function ChampionshipsScreen({ state, category, onSelect }: { state: GameState; category: CategoryId | null; onSelect: (c: CategoryId) => void }) {
  const season = state.seasons.find((s) => s.category === category) ?? state.seasons[0];
  const trophies = [...state.trophies].reverse();

  return (
    <div className="screen-grid">
      <div className="screen-col">
        {state.seasons.length > 1 && (
          <div className="chips" role="tablist" aria-label="Campeonato">
            {state.seasons.map((s) => (
              <button key={s.category} role="tab" aria-selected={s === season} className={`chip ${s === season ? "active" : ""}`} onClick={() => onSelect(s.category)}>
                <i className={`race-dot cat-${categoryIndex(s.category)}`} /> {categoryDef(s.category).name}
                <small>{seasonDrivers(state, s).map((d) => d.name.split(" ")[0]).join(", ")}</small>
              </button>
            ))}
          </div>
        )}
        {season ? (
          <ChampionshipCard state={state} season={season} />
        ) : (
          <div className="card">
            <h3>Campeonatos</h3>
            <p className="hint">Contrate um piloto para a equipe voltar a disputar campeonatos.</p>
          </div>
        )}
      </div>

      <div className="screen-col">
        {season && <Standings season={season} />}
        <div className="card">
          <h3>Sala de troféus</h3>
          {trophies.length === 0 ? (
            <p className="hint">Termine um campeonato entre os 3 primeiros para ganhar seu primeiro troféu.</p>
          ) : (
            <ul className="trophies">
              {trophies.map((t, i) => (
                <li key={`${t.year}-${t.category}-${t.driver}-${i}`}>
                  <span className="medal">{MEDAL[t.position - 1]}</span>
                  <div>
                    <strong>
                      {t.position}º · {categoryDef(t.category).name} {t.year}
                    </strong>
                    <small className="muted">{t.driver}</small>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

function ChampionshipCard({ state, season }: { state: GameState; season: Season }) {
  const cat = categoryDef(season.category);
  const next = CATEGORIES[categoryIndex(season.category) + 1];
  return (
    <div className="card">
      <div className="card-head">
        <div>
          <h3>
            {cat.name} {season.year}
          </h3>
          <small className="muted">
            Hoje é {dateLabel(today(state))} · {season.round} de {season.calendar.length} etapas disputadas
          </small>
        </div>
      </div>
      <Calendar state={state} season={season} />
      <p className="hint">
        {next ? `Os ${PROMOTION_SPOTS} primeiros ganham acesso à ${next.name}. ` : "Esta é a categoria máxima. "}O campeão leva o troféu e{" "}
        {money(cat.firstPrize * SEASON_PRIZE[0])}.
      </p>
    </div>
  );
}

function Standings({ season }: { season: Season }) {
  const next = CATEGORIES[categoryIndex(season.category) + 1];
  const table = sortStandings(season.standings);
  return (
    <div className="card">
      <h3>Classificação · {categoryDef(season.category).name}</h3>
      <table className="standings-table">
        <thead>
          <tr>
            <th>#</th>
            <th>Piloto</th>
            <th title="Vitórias">V</th>
            <th>Pts</th>
          </tr>
        </thead>
        <tbody>
          {table.map((r, i) => (
            <tr key={r.id} className={`${r.isPlayer ? "mine" : ""} ${next && i === PROMOTION_SPOTS - 1 ? "cut" : ""}`}>
              <td className="pos">{i + 1}</td>
              <td>
                <strong>{r.name}</strong>
                <small>{r.team}</small>
              </td>
              <td>{r.wins}</td>
              <td className="pts">{r.points}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
