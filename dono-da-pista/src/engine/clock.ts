// Relógio do jogador: rodar ou pausar o calendário.
// Pausado serve para pensar com calma; com o jogo fechado o tempo sempre anda (é um idle).

import type { ActionResult } from "./actions";
import type { GameState } from "./types";

export function setPaused(state: GameState, paused: boolean): ActionResult {
  state.clock.paused = paused;
  return { ok: true };
}
