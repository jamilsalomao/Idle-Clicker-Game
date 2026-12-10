// Resumo de quando o jogo estava fechado.

import { categoryDef } from "../../engine/economy";
import type { OfflineReport } from "../../engine/save";
import { duration, money, num } from "../format";
import { useHold } from "../useHold";

export default function OfflineModal({ report, onClose }: { report: OfflineReport; onClose: () => void }) {
  useHold("offline", true);
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h2>Bem-vindo de volta!</h2>
        <p className="muted">Você ficou fora por {duration(report.awaySeconds)}. Enquanto isso, a equipe:</p>
        <ul className="summary">
          <li>
            <strong>{num(report.races)}</strong> corridas disputadas
          </li>
          <li>
            <strong>{num(report.wins)}</strong> vitórias
          </li>
          <li>
            <strong>{money(report.moneyEarned)}</strong> faturados
          </li>
          <li>
            <strong>{num(report.fameEarned)}</strong> de fama
          </li>
          {report.seasons > 0 && (
            <li>
              <strong>{num(report.seasons)}</strong> {report.seasons === 1 ? "temporada encerrada" : "temporadas encerradas"}
            </li>
          )}
          {report.events > 0 && (
            <li>
              <strong>{num(report.events)}</strong> {report.events === 1 ? "acontecimento" : "acontecimentos"}
            </li>
          )}
          {report.titles > 0 && (
            <li>
              <strong>{num(report.titles)}</strong> {report.titles === 1 ? "título" : "títulos"}
            </li>
          )}
        </ul>
        {report.unlocked && (
          <p className="access">Acesso conquistado à {categoryDef(report.unlocked).name}! Suba o piloto na tela Pilotos.</p>
        )}
        <button className="buy wide" onClick={onClose}>
          Continuar
        </button>
      </div>
    </div>
  );
}
