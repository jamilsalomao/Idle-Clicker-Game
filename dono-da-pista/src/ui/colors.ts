// Cores das equipes: a sua é sempre laranja; as rivais saem de uma paleta pelo nome.

export const PLAYER_COLOR = "#ff7a1a";
const PALETTE = ["#5aa9ff", "#5fd38a", "#c084fc", "#f472b6", "#2dd4bf", "#e5e7eb", "#a3e635", "#fb7185", "#94a3b8", "#818cf8", "#38bdf8", "#d6a676"];

export function teamColor(team: string): string {
  let h = 0;
  for (const ch of team) h = (h * 31 + ch.charCodeAt(0)) | 0;
  return PALETTE[Math.abs(h) % PALETTE.length];
}

/** Tons de pele e cabelo variados, escolhidos de forma fixa pelo nome. */
const SKINS = ["#f1c7a3", "#d9a273", "#b97a4e", "#8d5a3b", "#6b4329", "#f6d7bd"];
const HAIRS = ["#2b1d14", "#4a2f1d", "#111111", "#7a4b23", "#c9a25b", "#3b3b3b"];

function hash(text: string): number {
  let h = 7;
  for (const ch of text) h = (h * 33 + ch.charCodeAt(0)) | 0;
  return Math.abs(h);
}

export function looksFor(name: string): { skin: string; hair: string } {
  const h = hash(name);
  return { skin: SKINS[h % SKINS.length], hair: HAIRS[(h >> 3) % HAIRS.length] };
}
