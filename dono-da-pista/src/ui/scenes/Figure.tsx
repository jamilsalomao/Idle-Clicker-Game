// Bonequinho das cenas, desenhado em SVG. A origem (x, y) é o ponto entre os pés.

export type Pose = "stand" | "armsUp" | "handRight" | "handLeft" | "sit";

export interface FigureProps {
  x: number;
  y: number;
  /** Cor do macacão ou da roupa. */
  color: string;
  skin: string;
  hair: string;
  pose?: Pose;
  /** Capacete no lugar do cabelo (pilotos na pista). */
  helmet?: boolean;
  /** Óculos escuros (chefes de equipe rival). */
  shades?: boolean;
  /** Gravata (apresentadores e executivos). */
  tie?: boolean;
  scale?: number;
  /** Segura a taça acima da cabeça (só com pose "armsUp"). */
  trophy?: boolean;
}

const PANTS = "#2a2e35";
const SHOE = "#15171b";

function Trophy({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M-9 -22 h18 v6 a9 9 0 0 1 -18 0 Z" fill="#f2c94c" stroke="#b8902a" strokeWidth="1" />
      <path d="M-9 -19 h-4 a4 4 0 0 0 4 6 M9 -19 h4 a4 4 0 0 1 -4 6" fill="none" stroke="#f2c94c" strokeWidth="2" />
      <rect x="-2" y="-7" width="4" height="5" fill="#e0b43c" />
      <rect x="-6" y="-3" width="12" height="4" rx="1" fill="#b8902a" />
    </g>
  );
}

export default function Figure({ x, y, color, skin, hair, pose = "stand", helmet, shades, tie, scale = 1, trophy }: FigureProps) {
  const sitting = pose === "sit";
  // Sentado, o corpo fica mais baixo e as pernas dobram para a frente.
  const hip = sitting ? -18 : -16;
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      {sitting ? (
        <>
          <rect x={-9} y={hip} width={22} height={7} rx={3} fill={PANTS} />
          <rect x={7} y={hip} width={7} height={18} rx={3} fill={PANTS} />
          <rect x={6} y={-2} width={11} height={4} rx={2} fill={SHOE} />
        </>
      ) : (
        <>
          <rect x={-9} y={hip} width={7} height={16} rx={3} fill={PANTS} />
          <rect x={2} y={hip} width={7} height={16} rx={3} fill={PANTS} />
          <rect x={-11} y={-3} width={10} height={4} rx={2} fill={SHOE} />
          <rect x={1} y={-3} width={10} height={4} rx={2} fill={SHOE} />
        </>
      )}

      {/* braços atrás do corpo quando levantados */}
      {pose === "armsUp" && (
        <>
          <rect x={-17} y={hip - 54} width={6} height={28} rx={3} fill={color} />
          <rect x={11} y={hip - 54} width={6} height={28} rx={3} fill={color} />
          <circle cx={-14} cy={hip - 55} r={3.5} fill={skin} />
          <circle cx={14} cy={hip - 55} r={3.5} fill={skin} />
          {trophy && <Trophy x={0} y={hip - 56} />}
        </>
      )}

      <rect x={-12} y={hip - 30} width={24} height={32} rx={8} fill={color} />
      <rect x={-12} y={hip - 30} width={24} height={32} rx={8} fill="url(#figure-shade)" />
      {tie && <path d={`M0 ${hip - 29} l-3 4 l3 14 l3 -14 Z`} fill="#c43c3c" />}
      {tie && <path d={`M-6 ${hip - 30} L0 ${hip - 24} L6 ${hip - 30}`} fill="#f4f1ea" />}

      {(pose === "stand" || pose === "sit") && (
        <>
          <rect x={-17} y={hip - 28} width={6} height={22} rx={3} fill={color} />
          <rect x={11} y={hip - 28} width={6} height={22} rx={3} fill={color} />
          <circle cx={-14} cy={hip - 5} r={3.5} fill={skin} />
          <circle cx={14} cy={hip - 5} r={3.5} fill={skin} />
        </>
      )}
      {pose === "handRight" && (
        <>
          <rect x={-17} y={hip - 28} width={6} height={22} rx={3} fill={color} />
          <circle cx={-14} cy={hip - 5} r={3.5} fill={skin} />
          <rect x={8} y={hip - 24} width={22} height={6} rx={3} fill={color} />
          <circle cx={31} cy={hip - 21} r={3.5} fill={skin} />
        </>
      )}
      {pose === "handLeft" && (
        <>
          <rect x={11} y={hip - 28} width={6} height={22} rx={3} fill={color} />
          <circle cx={14} cy={hip - 5} r={3.5} fill={skin} />
          <rect x={-30} y={hip - 24} width={22} height={6} rx={3} fill={color} />
          <circle cx={-31} cy={hip - 21} r={3.5} fill={skin} />
        </>
      )}

      {/* cabeça */}
      <rect x={-3} y={hip - 35} width={6} height={6} fill={skin} />
      {helmet ? (
        <>
          <circle cx={0} cy={hip - 44} r={12} fill={color} stroke="#f4f1ea" strokeWidth={1.5} />
          <rect x={-8} y={hip - 47} width={16} height={7} rx={3} fill="#1c2a38" />
          <rect x={-6} y={hip - 46} width={5} height={2} rx={1} fill="#5aa9ff" opacity={0.7} />
        </>
      ) : (
        <>
          <circle cx={0} cy={hip - 44} r={11} fill={skin} />
          <path d={`M-11 ${hip - 45} a11 11 0 0 1 22 0 q-4 -5 -11 -5 q-7 0 -11 5 Z`} fill={hair} />
          {shades ? (
            <rect x={-8} y={hip - 47} width={16} height={4} rx={2} fill="#111" />
          ) : (
            <>
              <circle cx={-4} cy={hip - 45} r={1.4} fill="#1a1a1a" />
              <circle cx={4} cy={hip - 45} r={1.4} fill="#1a1a1a" />
            </>
          )}
          <path d={`M-3.5 ${hip - 40} q3.5 3 7 0`} fill="none" stroke="#1a1a1a" strokeWidth={1.2} strokeLinecap="round" />
        </>
      )}
    </g>
  );
}

/** Gradiente usado no corpo dos bonecos; coloque uma vez dentro de cada <svg>. */
export function FigureDefs() {
  return (
    <defs>
      <linearGradient id="figure-shade" x1="0" x2="1">
        <stop offset="0" stopColor="#fff" stopOpacity="0.12" />
        <stop offset="1" stopColor="#000" stopOpacity="0.18" />
      </linearGradient>
    </defs>
  );
}
