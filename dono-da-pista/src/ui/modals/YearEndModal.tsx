// 31 de dezembro: o jogo pausa e cada campeonato da equipe ganha a sua cerimônia,
// com o pódio (o campeão levanta a taça), os prêmios do ano e o acesso de quem subiu.

import { useState } from "react";
import { setDriverCategory } from "../../engine/actions";
import { categoryDef } from "../../engine/economy";
import type { DriverSeasonResult, GameState, YearResult } from "../../engine/types";
import { act } from "../act";
import { money, num } from "../format";
import Podium from "../scenes/Podium";
import { useHold } from "../useHold";

function headline(best: DriverSeasonResult | undefined): string {
  if (!best || best.position === 0) return "Nenhum piloto da equipe pontuou este ano.";
  const first = best.name.split(" ")[0];
  if (best.position === 1) return `${first} é campeão!`;
  if (best.position <= 3) return `Pódio no campeonato: ${first} terminou em ${best.position}º!`;
  return `Seu melhor piloto terminou em ${best.position}º.`;
}

export default function YearEndModal({ state, year, onClose }: { state: GameState; year: YearResult; onClose: () => void }) {
  const [page, setPage] = useState(0);
  const [moved, setMoved] = useState<Record<string, boolean>>({});
  useHold("fim-do-ano", true);
  const result = year.results[page];
  if (!result) return null;
  const cat = categoryDef(result.category);
  const last = page === year.results.length - 1;
  const places = result.standings.slice(0, 3);

  const moveUp = (driverId: string, to: NonNullable<DriverSeasonResult["qualifiedFor"]>) => {
    act((s) => setDriverCategory(s, driverId, to));
    setMoved((m) => ({ ...m, [driverId]: true }));
  };

  return (
    <div className="modal-backdrop">
      <div className="modal season-end" role="dialog" aria-labelledby="season-end-title">
        <div className="card-head">
          <small className="muted">
            Prêmios do ano · {cat.name} {year.year}
          </small>
          {year.results.length > 1 && (
            <small className="muted">
              {page + 1} de {year.results.length}
            </small>
          )}
        </div>
        <h2 id="season-end-title">{headline(result.team[0])}</h2>
        <Podium places={places} confetti={places.some((p) => p.isPlayer)} key={result.category} />

        <ul className="team-results">
          {result.team.map((t) => {
            const driver = state.drivers.find((d) => d.id === t.driverId);
            const canMove = t.qualifiedFor !== null && driver !== undefined && driver.category === result.category && !moved[t.driverId];
            return (
              <li key={t.driverId}>
                <div>
                  <strong>{t.name}</strong>
                  <small className="muted">
                    {t.position > 0 ? `${t.position}º lugar` : "sem pontos"}
                    {t.prize > 0 && ` · +${money(t.prize)} · +${num(t.fame)} fama`}
                  </small>
                </div>
                {canMove && (
                  <button className="buy" onClick={() => moveUp(t.driverId, t.qualifiedFor!)}>
                    Subir para a {categoryDef(t.qualifiedFor!).name}
                  </button>
                )}
                {moved[t.driverId] && <span className="badge ok">Vai correr a {categoryDef(t.qualifiedFor!).name}</span>}
                {t.qualifiedFor === null && t.position > 3 && <small className="muted">precisa do top 3 para subir</small>}
              </li>
            );
          })}
        </ul>

        <ul className="awards">
          {result.awards.map((a) => (
            <li key={a.title} className={a.isPlayer ? "mine" : ""}>
              <small>{a.title}</small>
              <strong>{a.name}</strong>
              <span className="muted">
                {a.team ? `${a.team} · ` : ""}
                {a.detail}
              </span>
            </li>
          ))}
        </ul>

        <div className="modal-actions">
          {last ? (
            <button className="buy wide" onClick={onClose}>
              Começar a temporada {year.year + 1}
            </button>
          ) : (
            <button className="buy wide" onClick={() => setPage(page + 1)}>
              Próximo campeonato →
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
