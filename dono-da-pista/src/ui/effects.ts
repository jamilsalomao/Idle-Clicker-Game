// Textos curtos para o efeito de eventos e propostas.

import type { EventEffect, PendingChoice } from "../engine/types";
import { money, num } from "./format";

/** "+$ 600 · −20 fama · +80 xp" (só o que muda). */
export function effectText(e: EventEffect): string {
  const parts: string[] = [];
  if (e.money) parts.push(`${e.money > 0 ? "+" : "−"}${money(Math.abs(e.money))}`);
  if (e.fame) parts.push(`${e.fame > 0 ? "+" : "−"}${num(Math.abs(e.fame))} fama`);
  if (e.xp) parts.push(`+${num(e.xp)} xp`);
  if (e.loseDriver) parts.push("sai da equipe");
  return parts.join(" · ") || "nada muda";
}

export function choiceHint(c: PendingChoice): string {
  if (c.outcomes.length === 1) return effectText(c.outcomes[0].effect);
  return c.outcomes.map((o) => `${Math.round(o.chance * 100)}%: ${effectText(o.effect)}`).join(" | ");
}

export function tone(e: EventEffect): "good" | "bad" | "" {
  const score = Math.sign(e.money) + Math.sign(e.fame) + (e.xp > 0 ? 1 : 0) - (e.loseDriver ? 1 : 0);
  return score > 0 ? "good" : score < 0 ? "bad" : "";
}
