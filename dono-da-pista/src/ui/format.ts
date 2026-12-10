const compact = new Intl.NumberFormat("pt-BR", { notation: "compact", maximumFractionDigits: 1 });
const small = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 });
const tiny = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 });

export function num(n: number): string {
  const abs = Math.abs(n);
  if (abs < 1) return tiny.format(n);
  return abs < 1000 ? small.format(n) : compact.format(n);
}

export function money(n: number): string {
  return `$ ${num(n)}`;
}

export function duration(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h > 0) return `${h} h ${m} min`;
  if (m > 0) return sec > 0 ? `${m} min ${sec} s` : `${m} min`;
  return `${sec} s`;
}

export function pct(n: number): string {
  return `${small.format(n * 100)}%`;
}

/** Nome da categoria com a preposição certa: "no Kart do Bairro", "na Regional". */
export const inCategory = (c: { name: string; article: "o" | "a" }) => `${c.article === "o" ? "no" : "na"} ${c.name}`;
export const ofCategory = (c: { name: string; article: "o" | "a" }) => `${c.article === "o" ? "do" : "da"} ${c.name}`;
export const theCategory = (c: { name: string; article: "o" | "a" }) => `${c.article} ${c.name}`;
