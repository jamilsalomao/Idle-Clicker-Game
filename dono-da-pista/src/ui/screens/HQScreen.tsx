// Tela "Sede": patrocínio, gerentes, números da equipe e o arquivo de notícias.

import { buySponsorship, collectSponsorship, hireManager } from "../../engine/actions";
import { MANAGERS } from "../../engine/content";
import { milestoneMultiplier, nextMilestone, salaryPerSecond, sponsorshipCost, sponsorshipIncome, sponsorshipVaultCap } from "../../engine/economy";
import { dateLabel } from "../../engine/season";
import type { GameState } from "../../engine/types";
import { resetGame } from "../../store";
import { act } from "../act";
import { effectText, tone } from "../effects";
import { money, num } from "../format";

function Milestone({ level }: { level: number }) {
  const next = nextMilestone(level);
  const mult = milestoneMultiplier(level);
  return (
    <small className="muted">
      {mult > 1 && <span className="badge">×{mult}</span>} {next !== null && `próximo ×2 no nível ${next}`}
    </small>
  );
}

export default function HQScreen({ state }: { state: GameState }) {
  const income = sponsorshipIncome(state);
  const cap = sponsorshipVaultCap(state);
  const vaultFill = cap > 0 ? state.sponsorship.pending / cap : 0;
  const spCost = sponsorshipCost(state);
  const titles = state.trophies.filter((t) => t.position === 1).length;

  return (
    <div className="screen-grid">
      <div className="screen-col">
        <div className="card">
          <div className="card-head">
            <div>
              <h3>Escritório de Patrocínio</h3>
              <small className="muted">
                Nível {state.sponsorship.level} · {money(income)}/s
              </small>
            </div>
            <button className="buy" disabled={state.money < spCost} onClick={() => act((s) => buySponsorship(s))}>
              Melhorar <span>{money(spCost)}</span>
            </button>
          </div>
          <Milestone level={state.sponsorship.level} />
          {state.managers.patrocinio ? (
            <p className="auto">Gerente coletando automaticamente</p>
          ) : (
            <div className="vault">
              <div className="bar">
                <div className="bar-fill" style={{ width: `${Math.min(1, vaultFill) * 100}%` }} />
              </div>
              <button className="collect" disabled={state.sponsorship.pending < 0.5} onClick={() => act((s) => collectSponsorship(s))}>
                Coletar {money(state.sponsorship.pending)}
                {vaultFill >= 1 && " (cofre cheio)"}
              </button>
            </div>
          )}
          {state.sponsorship.level === 0 && <p className="hint">Compre o 1º nível para os patrocinadores começarem a pagar.</p>}
        </div>

        <div className="card">
          <h3>Gerentes</h3>
          <ul className="rows">
            {MANAGERS.map((m) => (
              <li key={m.id}>
                <div>
                  <strong>{m.name}</strong>
                  <br />
                  <small className="muted">{m.description}</small>
                </div>
                {state.managers[m.id] ? (
                  <span className="badge ok">Contratado</span>
                ) : (
                  <button className="buy" disabled={state.money < m.cost} onClick={() => act((s) => hireManager(s, m.id))}>
                    Contratar <span>{money(m.cost)}</span>
                  </button>
                )}
              </li>
            ))}
          </ul>
        </div>

        <div className="card">
          <h3>Números da equipe</h3>
          <ul className="summary">
            <li>
              <strong>{num(state.stats.races)}</strong> corridas
            </li>
            <li>
              <strong>{num(state.stats.wins)}</strong> vitórias
            </li>
            <li>
              <strong>{num(titles)}</strong> {titles === 1 ? "título" : "títulos"}
            </li>
            <li>
              <strong>{money(state.stats.totalEarned)}</strong> faturados
            </li>
            <li>
              <strong>{money(salaryPerSecond(state) * 60)}</strong> de salários por minuto
            </li>
            <li>
              <strong>{num(state.stats.events)}</strong> acontecimentos
            </li>
          </ul>
        </div>
      </div>

      <div className="screen-col">
        <div className="card">
          <h3>Arquivo de notícias</h3>
          {state.news.length === 0 ? (
            <p className="hint">As notícias e as respostas às propostas aparecem aqui.</p>
          ) : (
            <ul className="news">
              {state.news.map((n) => (
                <li key={n.id}>
                  <div>
                    <strong>{n.title}</strong>
                    <small className="muted">
                      {dateLabel(n.day)} de {n.year} · {n.text}
                    </small>
                  </div>
                  <span className={`effect ${tone(n.effect)}`}>{effectText(n.effect)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
        <footer>
          <small className="muted">Protótipo · salvamento automático a cada 10 s</small>
          <button
            className="ghost"
            onClick={() => {
              if (confirm("Apagar o save e começar do zero?")) resetGame();
            }}
          >
            Recomeçar do zero
          </button>
        </footer>
      </div>
    </div>
  );
}
