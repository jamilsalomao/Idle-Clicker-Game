// Executa uma ação e mostra um aviso curto quando ela falha.

import { useSyncExternalStore } from "react";
import type { ActionResult } from "../engine/actions";
import type { GameState } from "../engine/types";
import { dispatch } from "../store";

let toast: { id: number; text: string } | null = null;
const listeners = new Set<() => void>();
let timer: ReturnType<typeof setTimeout> | undefined;

function notify(text: string): void {
  toast = { id: (toast?.id ?? 0) + 1, text };
  listeners.forEach((l) => l());
  clearTimeout(timer);
  timer = setTimeout(() => {
    toast = null;
    listeners.forEach((l) => l());
  }, 2200);
}

export function act(action: (draft: GameState) => ActionResult): void {
  const result = dispatch(action);
  if (!result.ok) notify(result.error);
}

export function useToast() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => toast,
  );
}
