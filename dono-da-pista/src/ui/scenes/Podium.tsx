// Pódio com os 3 primeiros: o campeão levanta a taça e cai confete quando é da sua equipe.

import { PLAYER_COLOR, looksFor, teamColor } from "../colors";
import Figure, { FigureDefs } from "./Figure";

export interface PodiumPlace {
  name: string;
  team: string;
  isPlayer: boolean;
}

const STEPS = [
  { place: 2, x: 80, top: 118 },
  { place: 1, x: 160, top: 96 },
  { place: 3, x: 240, top: 134 },
];

const CONFETTI = ["#ff7a1a", "#f2c94c", "#5aa9ff", "#5fd38a", "#f472b6", "#f4f1ea"];

export default function Podium({ places, confetti }: { places: PodiumPlace[]; confetti?: boolean }) {
  return (
    <svg className="podium" viewBox="0 0 320 200" role="img" aria-label={`Pódio: ${places.map((p) => p.name).join(", ")}`}>
      <FigureDefs />
      <defs>
        <radialGradient id="podium-light" cx="0.5" cy="0" r="0.9">
          <stop offset="0" stopColor="#ffdca8" stopOpacity="0.35" />
          <stop offset="1" stopColor="#ffdca8" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width={320} height={200} fill="#15171b" />
      <rect width={320} height={200} fill="url(#podium-light)" />
      {STEPS.map(({ place, x, top }) => {
        const p = places[place - 1];
        if (!p) return null;
        const looks = looksFor(p.name);
        const color = p.isPlayer ? PLAYER_COLOR : teamColor(p.team);
        return (
          <g key={place}>
            <Figure x={x} y={top} color={color} skin={looks.skin} hair={looks.hair} pose={place === 1 ? "armsUp" : "stand"} trophy={place === 1} />
            <rect x={x - 38} y={top} width={76} height={200 - top} fill={place === 1 ? "#3a3f48" : "#2e333b"} stroke={p.isPlayer ? PLAYER_COLOR : "#454b55"} />
            <text x={x} y={top + 24} textAnchor="middle" fontSize={20} fontWeight={800} fill={place === 1 ? "#f2c94c" : "#c9ccd1"}>
              {place}
            </text>
            <text x={x} y={top + 40} textAnchor="middle" fontSize={8.5} fontWeight={700} fill={p.isPlayer ? PLAYER_COLOR : "#eceae4"}>
              {p.name}
            </text>
            <text x={x} y={top + 51} textAnchor="middle" fontSize={7} fill="#9aa0a8">
              {p.team}
            </text>
          </g>
        );
      })}
      {confetti &&
        Array.from({ length: 36 }, (_, i) => (
          <rect
            key={i}
            className="confetti"
            x={(i * 53) % 320}
            y={-10}
            width={4}
            height={7}
            fill={CONFETTI[i % CONFETTI.length]}
            style={{ animationDelay: `${(i % 9) * 0.25}s`, animationDuration: `${2.4 + (i % 5) * 0.35}s` }}
          />
        ))}
    </svg>
  );
}
