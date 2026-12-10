// Replay da corrida num circuito 2D. O resultado já foi calculado pelo motor;
// aqui cada carro só anda na velocidade que garante cruzar a linha na ordem certa.

import { useEffect, useMemo, useRef, useState } from "react";
import { trackDef } from "../engine/economy";
import type { RaceResult } from "../engine/types";
import { buildReplay, distanceAt, hasFinished, hasRetired, lapLabel } from "./raceReplay";
import { PLAYER_COLOR, teamColor } from "./colors";
import { pointAt, trackShape, VIEW_H, VIEW_W } from "./trackGeometry";
import Vehicle, { VEHICLE_BY_CATEGORY } from "./Vehicle";


function StartLine({ x, y, angle }: { x: number; y: number; angle: number }) {
  const cells = [];
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 2; col++) {
      cells.push(
        <rect key={`${row}-${col}`} x={-2 + col * 2} y={-9.5 + row * 2.375} width={2} height={2.375} fill={(row + col) % 2 ? "#111" : "#f4f1ea"} />,
      );
    }
  }
  return <g transform={`translate(${x} ${y}) rotate(${angle})`}>{cells}</g>;
}

export default function RaceTrack({ race, onFinished }: { race: RaceResult | null; onFinished?: (raceId: number) => void }) {
  const [ms, setMs] = useState(0);
  const finished = useRef(onFinished);
  finished.current = onFinished;
  const plan = useMemo(() => (race ? buildReplay(race) : null), [race?.id]); // recalcula só quando chega uma corrida nova

  useEffect(() => {
    if (!plan) return;
    const start = performance.now();
    let frame = 0;
    const loop = (now: number) => {
      const elapsed = now - start;
      setMs(Math.min(elapsed, plan.endMs));
      if (elapsed < plan.endMs) frame = requestAnimationFrame(loop);
      else if (race) finished.current?.(race.id);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [plan]);

  if (!race || !plan) {
    return <div className="circuit-empty">A primeira largada acontece em breve.</div>;
  }

  const track = trackDef(race.trackId, race.category);
  const shape = trackShape(track.layout);
  const vehicle = VEHICLE_BY_CATEGORY[race.category];
  const live = plan.runners.map((r) => ({
    r,
    color: r.entry.isPlayer ? PLAYER_COLOR : teamColor(r.entry.team),
    dist: distanceAt(r, ms),
    finished: hasFinished(r, ms),
    out: hasRetired(r, ms),
  }));
  // Ordem ao vivo: quem cruzou a linha (pela ordem de chegada), quem corre (pela distância), quem abandonou.
  const order = [...live].sort((a, b) => {
    const rank = (x: typeof a) => (x.finished ? 2 : x.out ? 0 : 1);
    if (rank(a) !== rank(b)) return rank(b) - rank(a);
    if (a.finished) return a.r.finishRank - b.r.finishRank;
    return b.dist - a.dist;
  });
  const start = pointAt(shape, 0);

  return (
    <div className="race-view">
      <div className="circuit-wrap">
        <svg className="circuit" viewBox={`0 0 ${VIEW_W} ${VIEW_H}`} role="img" aria-label={`${track.name}, ${track.city}`}>
          <rect width={VIEW_W} height={VIEW_H} fill="#1d3323" />
          <path d={shape.d} fill="none" stroke="#e9e6df" strokeWidth={25} strokeLinejoin="round" />
          <path d={shape.d} fill="none" stroke="#c43c3c" strokeWidth={25} strokeLinejoin="round" strokeDasharray="5 5" />
          <path d={shape.d} fill="none" stroke="#3b4048" strokeWidth={20} strokeLinejoin="round" />
          <path d={shape.d} fill="none" stroke="#565c66" strokeWidth={0.8} strokeDasharray="6 8" />
          <StartLine {...start} />
          {[...live]
            .sort((a, b) => Number(a.r.entry.isPlayer) - Number(b.r.entry.isPlayer))
            .map(({ r, color, dist, out }) => {
              const p = pointAt(shape, dist, out ? r.lane * 3.2 : r.lane);
              return (
                <g key={r.entry.name + r.entry.team} opacity={out ? 0.55 : 1}>
                  <g transform={`translate(${p.x} ${p.y}) rotate(${p.angle})`}>
                    {r.entry.isPlayer && <circle r={11} fill="none" stroke={PLAYER_COLOR} strokeOpacity={0.6} strokeWidth={1.2} />}
                    <Vehicle kind={vehicle} color={color} />
                  </g>
                  {out && (
                    <text x={p.x} y={p.y + 3} textAnchor="middle" fontSize={9} fontWeight={700} fill="#ff6b6b">
                      ✕
                    </text>
                  )}
                  {r.entry.isPlayer && (
                    <text x={p.x} y={p.y - 13} textAnchor="middle" fontSize={7} fontWeight={700} fill={PLAYER_COLOR}>
                      {r.entry.name.split(" ")[0]}
                    </text>
                  )}
                </g>
              );
            })}
        </svg>
        <div className="circuit-hud">
          <strong>{track.name}</strong>
          <span>{track.city}</span>
        </div>
        <div className="circuit-lap">{lapLabel(plan, ms)}</div>
      </div>

      <ol className="standings">
        {order.map(({ r, color, finished, out }, i) => (
          <li key={r.entry.name + r.entry.team} className={r.entry.isPlayer ? "mine" : ""}>
            <span className="pos">{out ? "AB" : `${i + 1}º`}</span>
            <span className="swatch" style={{ background: color }} />
            <span className="who">{r.entry.isPlayer ? r.entry.name : r.entry.team}</span>
            <span className="state">{out ? "quebrou" : finished ? "chegou" : ""}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
