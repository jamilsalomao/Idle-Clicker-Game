// Tela "Pilotos": a equipe, a carreira de cada um e os olheiros.

import type { ReactNode } from "react";
import { buySlot, fireDriver, hireCandidate, SCOUT_NOW_COST, scoutNow, setDriverCategory, slotCost } from "../../engine/actions";
import { CATEGORIES, RARITIES, xpForLevel } from "../../engine/content";
import { effectiveConsistency, effectiveSpeed } from "../../engine/drivers";
import { carPower, categoryDef, categoryIndex, recommendedPower } from "../../engine/economy";
import { seasonFor, sortStandings } from "../../engine/season";
import type { CategoryId, Driver, GameState } from "../../engine/types";
import { act } from "../act";
import { duration, inCategory, money, num, theCategory } from "../format";

function StatBar({ label, value }: { label: string; value: number }) {
  return (
    <div className="statbar">
      <small>{label}</small>
      <div className="bar thin">
        <div className="bar-fill" style={{ width: `${value}%` }} />
      </div>
      <small>{Math.round(value)}</small>
    </div>
  );
}

function DriverCard({ d, career, children }: { d: Driver; career?: ReactNode; children: ReactNode }) {
  const maxLevel = RARITIES[d.rarity].maxLevel;
  return (
    <div className={`driver rarity-${d.rarity}`}>
      <div className="avatar">{d.name.slice(0, 1)}</div>
      <div className="driver-body">
        <div className="driver-head">
          <strong>{d.name}</strong>
          <span className={`rarity tag-${d.rarity}`}>{RARITIES[d.rarity].name}</span>
        </div>
        <small className="muted">
          Nível {d.level}/{maxLevel}
          {d.level < maxLevel && ` · ${Math.floor(d.xp)}/${xpForLevel(d.level)} xp`} · salário {money(d.salaryPerMin)}/min
        </small>
        <StatBar label="Velocidade" value={effectiveSpeed(d)} />
        <StatBar label="Consistência" value={effectiveConsistency(d)} />
        <StatBar label="Carisma" value={d.charisma} />
        {career}
      </div>
      <div className="driver-action">{children}</div>
    </div>
  );
}

/** Categoria, posição no campeonato, carro e acesso de um piloto da equipe. */
function Career({ state, d, onOpenGarage }: { state: GameState; d: Driver; onOpenGarage: () => void }) {
  const cat = categoryDef(d.category);
  const season = seasonFor(state, d.category);
  const table = season ? sortStandings(season.standings) : [];
  const position = table.findIndex((r) => r.id === d.id) + 1;
  const points = table[position - 1]?.points ?? 0;
  const power = carPower(d.car);
  const rec = recommendedPower(d.category);
  const unlocked = CATEGORIES.filter((_, i) => i <= d.maxCategory);
  const above = CATEGORIES[categoryIndex(d.category) + 1];
  const canMoveUp = above !== undefined && categoryIndex(above.id) <= d.maxCategory;

  const move = (id: CategoryId) => {
    if (id === d.category) return;
    const target = categoryDef(id);
    const started = (seasonFor(state, id)?.round ?? 0) > 0 || (season?.round ?? 0) > 0;
    if (started && !confirm(`${d.name} vai deixar ${theCategory(cat)} e entrar ${inCategory(target)} com o ano em andamento, começando sem pontos. Continuar?`)) return;
    act((s) => setDriverCategory(s, d.id, id));
  };

  return (
    <div className="career">
      <div className="career-line">
        <span className={`cat-chip cat-${categoryIndex(d.category)}`}>{cat.name}</span>
        <small className="muted">{position > 0 ? `${position}º no campeonato · ${points} pts` : "fora do campeonato"}</small>
      </div>
      <div className="career-line">
        <small className="muted">Carro</small>
        <div className="bar thin grow">
          <div className={`bar-fill ${power >= rec ? "ok" : ""}`} style={{ width: `${Math.min(100, (power / rec) * 100)}%` }} />
        </div>
        <small>
          <strong className={power >= rec ? "pos" : "neg"}>{num(power)}</strong>
          <span className="muted"> / {num(rec)}</span>
        </small>
      </div>
      {canMoveUp && (
        <p className="access small">
          Acesso conquistado à {above.name}!{" "}
          <button className="buy" onClick={() => move(above.id)}>
            Subir para a {above.name}
          </button>
        </p>
      )}
      <div className="career-actions">
        <button onClick={onOpenGarage}>🔧 Carro</button>
        {unlocked.length > 1 && (
          <select value={d.category} onChange={(e) => move(e.target.value as CategoryId)} aria-label={`Categoria de ${d.name}`}>
            {unlocked.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        )}
      </div>
    </div>
  );
}

export default function DriversScreen({ state, onOpenGarage }: { state: GameState; onOpenGarage: (driverId: string) => void }) {
  const slot = slotCost(state);
  const full = state.drivers.length >= state.driverSlots;

  return (
    <div className="screen-grid">
      <div className="screen-col">
        <div className="card">
          <div className="card-head">
            <div>
              <h3>Sua equipe</h3>
              <small className="muted">
                {state.drivers.length}/{state.driverSlots} vagas · cada piloto tem a própria carreira e o próprio carro
              </small>
            </div>
            {slot !== null && (
              <button className="buy" disabled={state.money < slot} onClick={() => act((s) => buySlot(s))}>
                +1 vaga <span>{money(slot)}</span>
              </button>
            )}
          </div>
          {state.drivers.map((d) => (
            <DriverCard key={d.id} d={d} career={<Career state={state} d={d} onOpenGarage={() => onOpenGarage(d.id)} />}>
              <button
                className="ghost"
                onClick={() => {
                  if (confirm(`Dispensar ${d.name}? Ele não volta e leva o carro junto.`)) act((s) => fireDriver(s, d.id));
                }}
              >
                Dispensar
              </button>
            </DriverCard>
          ))}
          {state.drivers.length === 0 && <p className="hint">Sem pilotos, a equipe não corre e o calendário fica parado.</p>}
        </div>
      </div>

      <div className="screen-col">
        <div className="card">
          <div className="card-head">
            <div>
              <h3>Olheiros</h3>
              <small className="muted">Novos nomes em {duration(state.candidatesTimer)}</small>
            </div>
            <button className="ghost" disabled={state.money < SCOUT_NOW_COST} onClick={() => act((s) => scoutNow(s))}>
              Procurar agora {money(SCOUT_NOW_COST)}
            </button>
          </div>
          <p className="hint">Todo piloto contratado começa do zero: no Kart do Bairro, com um carro sem melhorias.</p>
          {state.candidates.map((c) => {
            const fameNeeded = RARITIES[c.rarity].fameRequired;
            const lacksFame = state.fame < fameNeeded;
            return (
              <DriverCard key={c.id} d={c}>
                <button
                  className="buy"
                  disabled={full || lacksFame || state.money < c.signingFee}
                  onClick={() => act((s) => hireCandidate(s, c.id))}
                  title={full ? "Compre outra vaga primeiro" : lacksFame ? `Precisa de ${num(fameNeeded)} de fama` : ""}
                >
                  Contratar <span>{money(c.signingFee)}</span>
                </button>
                {full && <small className="muted">sem vaga</small>}
                {lacksFame && <small className="neg">fama {num(fameNeeded)}</small>}
              </DriverCard>
            );
          })}
        </div>
      </div>
    </div>
  );
}
