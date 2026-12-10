// Veículos vistos de cima, apontando para a direita (+x), centrados em (0, 0).
// Cada categoria corre com um tipo: kart → fórmula de base → turismo → protótipo → fórmula mundial.

import type { CategoryId } from "../engine/types";

export type VehicleKind = "kart" | "formula" | "turismo" | "prototipo";

export const VEHICLE_BY_CATEGORY: Record<CategoryId, VehicleKind> = {
  kart: "kart",
  regional: "formula",
  nacional: "turismo",
  continental: "prototipo",
  mundial: "formula",
};

export const VEHICLE_NAMES: Record<VehicleKind, string> = {
  kart: "Kart",
  formula: "Fórmula",
  turismo: "Turismo",
  prototipo: "Protótipo",
};

const TIRE = "#111317";
const GLASS = "#1c2a38";

export default function Vehicle({ kind, color }: { kind: VehicleKind; color: string }) {
  switch (kind) {
    case "kart":
      return (
        <g>
          <rect x={-6} y={-6.2} width={3.4} height={2.2} rx={0.6} fill={TIRE} />
          <rect x={2.8} y={-6.2} width={3.4} height={2.2} rx={0.6} fill={TIRE} />
          <rect x={-6} y={4} width={3.4} height={2.2} rx={0.6} fill={TIRE} />
          <rect x={2.8} y={4} width={3.4} height={2.2} rx={0.6} fill={TIRE} />
          <rect x={-6.5} y={-4.2} width={13} height={8.4} rx={2.4} fill={color} />
          <rect x={5} y={-3.2} width={2} height={6.4} rx={1} fill={color} />
          <circle cx={-1.5} cy={0} r={2.4} fill="#f4f1ea" />
          <circle cx={-1.2} cy={0} r={1.1} fill={GLASS} />
        </g>
      );
    case "formula":
      return (
        <g>
          <rect x={3.6} y={-6} width={3.8} height={2.4} rx={0.6} fill={TIRE} />
          <rect x={3.6} y={3.6} width={3.8} height={2.4} rx={0.6} fill={TIRE} />
          <rect x={-7} y={-6.4} width={4.4} height={2.8} rx={0.6} fill={TIRE} />
          <rect x={-7} y={3.6} width={4.4} height={2.8} rx={0.6} fill={TIRE} />
          <path d="M10 0 L5 -1.6 L-4 -3 L-8 -2.6 L-8 2.6 L-4 3 L5 1.6 Z" fill={color} />
          <rect x={8.6} y={-5} width={1.8} height={10} rx={0.6} fill={color} />
          <rect x={-10} y={-5} width={2.2} height={10} rx={0.6} fill="#2a2e35" />
          <circle cx={-1} cy={0} r={1.6} fill="#f4f1ea" />
        </g>
      );
    case "turismo":
      return (
        <g>
          <rect x={-9} y={-5} width={18} height={10} rx={3.2} fill={color} />
          <rect x={1.6} y={-3.8} width={3.4} height={7.6} rx={1.2} fill={GLASS} />
          <rect x={-6.8} y={-3.6} width={2.6} height={7.2} rx={1} fill={GLASS} />
          <rect x={-3.6} y={-4.2} width={4.6} height={8.4} rx={0.8} fill={color} stroke="rgba(0,0,0,0.25)" strokeWidth={0.5} />
        </g>
      );
    case "prototipo":
      return (
        <g>
          <path d="M10.5 0 Q9 -5.4 -1 -5.6 L-9 -5.4 L-9 5.4 L-1 5.6 Q9 5.4 10.5 0 Z" fill={color} />
          <ellipse cx={0.5} cy={0} rx={3.6} ry={2.2} fill={GLASS} />
          <rect x={-10.6} y={-6} width={2.4} height={12} rx={0.8} fill="#2a2e35" />
        </g>
      );
  }
}
