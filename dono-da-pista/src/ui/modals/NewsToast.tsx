// Notícias pequenas não pausam o jogo: aparecem num aviso que some sozinho.

import { useEffect, useState } from "react";
import type { GameState, NewsItem } from "../../engine/types";
import { effectText, tone } from "../effects";

const SHOW_MS = 4500;

export default function NewsToast({ state }: { state: GameState }) {
  const latest = state.news[0];
  const [seen, setSeen] = useState(latest?.id);
  const [shown, setShown] = useState<NewsItem | null>(null);

  useEffect(() => {
    if (!latest || latest.id === seen) return;
    setSeen(latest.id);
    // Respostas a propostas já aparecem no modal da proposta.
    if (latest.proposal) return;
    setShown(latest);
  }, [latest, seen]);

  useEffect(() => {
    if (!shown) return;
    const timer = setTimeout(() => setShown(null), SHOW_MS);
    return () => clearTimeout(timer);
  }, [shown]);

  if (!shown) return null;
  return (
    <button key={shown.id} className={`news-toast ${tone(shown.effect)}`} onClick={() => setShown(null)} title="Fechar">
      <small>📰 Notícia</small>
      <strong>{shown.title}</strong>
      <span className="effect">{effectText(shown.effect)}</span>
    </button>
  );
}

