// Enquanto um modal está aberto, o calendário fica parado.

import { useEffect } from "react";
import { setHold } from "../store";

export function useHold(key: string, on: boolean): void {
  useEffect(() => {
    setHold(key, on);
    return () => setHold(key, false);
  }, [key, on]);
}
