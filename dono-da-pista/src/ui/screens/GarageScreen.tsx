// Tela "Oficina": o carro de cada piloto, melhorado peça por peça.

import { buyPart } from "../../engine/actions";
import { MANAGERS, PARTS } from "../../engine/content";
import {
  carPower,
  categoryDef,
  categoryIndex,
  dnfChance,
  milestoneMultiplier,
  nextMilestone,
  partCost,
  recommendedPower,
} from "../../engine/economy";
import type { GameState } from "../../engine/types";
import { act } from "../act";
import { PLAYER_COLOR } from "../colors";
import { money, num, pct } from "../format";
import Vehicle, { VEHICLE_BY_CATEGORY, VEHICLE_NAMES } from "../Vehicle";

function Milestone({ level }: { level: number }) {
  const next = nextMilestone(level);
  const mult = milestoneMultiplier(level);
  return (
    <small className="muted">
      {mult > 1 && <span className="badge">×{mult}</span>} {next !== null && `próximo ×2 no nível ${next}`}
    </small>
  );
}

export default function GarageScreen({ state, driverId, onSelect }: { state: GameState; driverId: string | null; onSelect: (id: string) => void }) {
  const driver = state.drivers.find((d) => d.id === driverId) ?? state.drivers[0];
  if (!driver) {
    return (
      <div className="card">
        <h3>Oficina</h3>
        <p className="hint">Contrate um piloto para ter um carro na oficina.</p>
      </div>
    );
  }
  const cat = categoryDef(driver.category);
  const power = carPower(driver.car);
  const rec = recommendedPower(driver.category);
  const kind = VEHICLE_BY_CATEGORY[driver.category];
  const chief = MANAGERS.find((m) => m.id === "oficina")!;

  return (
    <div className="screen-grid">
      <div className="screen-col">
        {state.drivers.length > 1 && (
          <div className="chips" role="tablist" aria-label="Carro de qual piloto">
            {state.drivers.map((d) => (
              <button key={d.id} role="tab" aria-selected={d.id === driver.id} className={`chip ${d.id === driver.id ? "active" : ""}`} onClick={() => onSelect(d.id)}>
                {d.name}
                <small>{categoryDef(d.category).name}</small>
              </button>
            ))}
          </div>
        )}
        <div className="card garage-car">
          <svg className="car-preview" viewBox="-15 -10 30 20" aria-hidden>
            <rect x={-15} y={-10} width={30} height={20} fill="#2a2e35" />
            <path d="M-15 7 H15" stroke="#3b4048" strokeWidth={0.6} strokeDasharray="2 2" />
            <g transform="scale(1.1)">
              <Vehicle kind={kind} color={PLAYER_COLOR} />
            </g>
          </svg>
          <div>
            <h3>Carro de {driver.name}</h3>
            <small className="muted">
              {VEHICLE_NAMES[kind]} · <span className={`cat-chip cat-${categoryIndex(driver.category)}`}>{cat.name}</span>
            </small>
          </div>
          <div className="career-line">
            <small className="muted">Poder</small>
            <div className="bar grow">
              <div className={`bar-fill ${power >= rec ? "ok" : ""}`} style={{ width: `${Math.min(100, (power / rec) * 100)}%` }} />
            </div>
            <small>
              <strong className={power >= rec ? "pos" : "neg"}>{num(power)}</strong>
              <span className="muted"> / {num(rec)} recomendado</span>
            </small>
          </div>
          <small className="muted">Chance de quebrar numa corrida: {pct(dnfChance(driver.car))}</small>
        </div>
      </div>

      <div className="screen-col">
        <div className="card">
          <h3>Peças</h3>
          <ul className="rows">
            {PARTS.map((p) => {
              const cost = partCost(driver.car, p.id);
              const level = driver.car[p.id];
              return (
                <li key={p.id}>
                  <div>
                    <strong>{p.name}</strong> <small className="muted">nv {level}</small>
                    <br />
                    <small className="muted">{p.description}</small> <Milestone level={level} />
                  </div>
                  <button className="buy" disabled={state.money < cost} onClick={() => act((s) => buyPart(s, driver.id, p.id))}>
                    +1 <span>{money(cost)}</span>
                  </button>
                </li>
              );
            })}
          </ul>
          <p className="hint">
            {state.managers.oficina
              ? "O Chefe da Oficina compra sozinho a melhoria mais barata de qualquer carro."
              : `Contrate o ${chief.name} na Sede para as melhorias saírem sozinhas.`}
          </p>
        </div>
      </div>
    </div>
  );
}
