import { salaryPerSecond, sponsorshipIncome } from "../engine/economy";
import { dateLabel, today } from "../engine/season";
import type { GameState } from "../engine/types";
import { money, num } from "./format";

export default function TopBar({ state }: { state: GameState }) {
  const net = sponsorshipIncome(state) - salaryPerSecond(state);
  return (
    <header className="topbar">
      <div className="brand">
        <span className="brand-mark" />
        <div>
          <strong>Dono da Pista</strong>
          <small>
            Sua Equipe · {dateLabel(today(state))} de {state.date.year}
          </small>
        </div>
      </div>
      <div className="stat">
        <small>Caixa</small>
        <strong>{money(state.money)}</strong>
        <small className={net >= 0 ? "pos" : "neg"}>
          {net >= 0 ? "+" : "−"}
          {money(Math.abs(net))}/s
        </small>
      </div>
      <div className="stat">
        <small>Fama</small>
        <strong>{num(state.fame)}</strong>
      </div>
      <div className="stat">
        <small>Vitórias</small>
        <strong>
          {num(state.stats.wins)} <span className="muted">/ {num(state.stats.races)}</span>
        </strong>
      </div>
      {state.clock.paused && <div className="paused-badge">⏸ Pausado</div>}
      {state.unpaid && <div className="warning">Salários atrasados: pilotos desmotivados (−20%)</div>}
    </header>
  );
}
