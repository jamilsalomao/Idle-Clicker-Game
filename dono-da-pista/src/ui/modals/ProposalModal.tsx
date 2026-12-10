// Proposta em tela cheia: o jogo pausa, a cena aparece e o jogador decide.
// Depois da escolha, o resultado aparece na mesma tela até o jogador continuar.

import { useState } from "react";
import { answerEvent } from "../../engine/actions";
import { dateLabel } from "../../engine/season";
import type { GameState, NewsItem, PendingEvent } from "../../engine/types";
import { getState } from "../../store";
import { act } from "../act";
import { choiceHint, effectText, tone } from "../effects";
import Scene from "../scenes/Scenes";
import { useHold } from "../useHold";

export default function ProposalModal({ state }: { state: GameState }) {
  const [answered, setAnswered] = useState<{ event: PendingEvent; news: NewsItem } | null>(null);
  const event = answered?.event ?? state.inbox[0];
  useHold("proposta", event !== undefined);
  if (!event) return null;

  const choose = (index: number) => {
    act((s) => answerEvent(s, event.id, index));
    const news = getState().news[0];
    if (news?.title === event.title) setAnswered({ event, news });
  };
  const waiting = state.inbox.length - (answered ? 0 : 1);

  return (
    <div className="modal-backdrop">
      <div className="modal proposal-modal" role="dialog" aria-labelledby="proposal-title">
        <Scene kind={event.defId} driverName={event.vars.piloto ?? ""} vars={event.vars} />
        <small className="muted">
          {dateLabel(event.day)} de {event.year} · {answered ? "Resultado" : "Proposta"}
        </small>
        <h2 id="proposal-title">{event.title}</h2>
        {answered ? (
          <>
            <p>{answered.news.text}</p>
            <p className={`effect big ${tone(answered.news.effect)}`}>{effectText(answered.news.effect)}</p>
            <button className="buy wide" onClick={() => setAnswered(null)}>
              {waiting > 0 ? `Próxima proposta (${waiting})` : "Continuar"}
            </button>
          </>
        ) : (
          <>
            <p className="muted">{event.text}</p>
            <div className="proposal-choices">
              {event.choices.map((c, i) => (
                <button key={c.label} className={i === 0 ? "buy" : "ghost"} onClick={() => choose(i)}>
                  {c.label}
                  <small>{choiceHint(c)}</small>
                </button>
              ))}
            </div>
            <small className="muted">O jogo fica pausado até você decidir.</small>
          </>
        )}
      </div>
    </div>
  );
}
