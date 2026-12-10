// Liga o motor ao React. Toda mudança é feita numa cópia do estado (structuredClone),
// então os componentes nunca veem um objeto ser alterado por baixo deles.

import { useSyncExternalStore } from "react";
import type { ActionResult } from "./engine/actions";
import { applyOffline, deserialize, SAVE_KEY, serialize, type OfflineReport } from "./engine/save";
import { newGame } from "./engine/state";
import { advance } from "./engine/tick";
import type { GameState } from "./engine/types";

const TICK_MS = 100;

const AUTOSAVE_MS = 10_000;

let state: GameState;
let offlineReport: OfflineReport | null = null;
const listeners = new Set<() => void>();

function load(): void {
  const saved = deserialize(localStorage.getItem(SAVE_KEY));
  if (saved) {
    state = saved.state;
    offlineReport = applyOffline(state, saved.savedAt, Date.now());
  } else {
    state = newGame();
  }
}

function set(next: GameState): void {
  state = next;
  listeners.forEach((l) => l());
}

export function save(): void {
  localStorage.setItem(SAVE_KEY, serialize(state, Date.now()));
}

/** Executa uma ação do jogador numa cópia; só publica se der certo. */
export function dispatch(action: (draft: GameState) => ActionResult): ActionResult {
  const draft = structuredClone(state);
  const result = action(draft);
  if (result.ok) set(draft);
  return result;
}

export function resetGame(): void {
  localStorage.removeItem(SAVE_KEY);
  offlineReport = null;
  set(newGame());
  save();
}

/** Leitura sem efeito colateral: o React pode chamar inicializadores duas vezes. */
export function getOfflineReport(): OfflineReport | null {
  return offlineReport;
}

export function clearOfflineReport(): void {
  offlineReport = null;
}

export function useGame(): GameState {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => state,
  );
}

// ---------- Pausas automáticas ----------

/** Modais que seguram o tempo enquanto estão abertos (proposta, pódio, boas-vindas). */
const holds = new Set<string>();

export function setHold(key: string, on: boolean): void {
  if (on) holds.add(key);
  else holds.delete(key);
}

/** O calendário só anda com o jogo rodando e nenhum modal aberto. */
export function isRunning(): boolean {
  return !state.clock.paused && holds.size === 0;
}

export function getState(): GameState {
  return state;
}

/** Loop do jogo: avança pelo tempo real decorrido, mesmo se a aba ficou em segundo plano. */
function start(): void {
  let last = performance.now();
  setInterval(() => {
    const now = performance.now();
    const dt = (now - last) / 1000;
    last = now;
    if (!isRunning()) return;
    const draft = structuredClone(state);
    advance(draft, dt);
    set(draft);
  }, TICK_MS);
  setInterval(save, AUTOSAVE_MS);
  window.addEventListener("beforeunload", save);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") save();
  });
}

load();
start();
