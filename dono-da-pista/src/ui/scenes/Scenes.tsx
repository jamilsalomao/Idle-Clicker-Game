// Cenas das propostas: cada tipo de evento tem um desenho próprio, com os bonecos da equipe.

import { PLAYER_COLOR, looksFor, teamColor } from "../colors";
import Figure, { FigureDefs } from "./Figure";

const W = 320;
const H = 170;

interface SceneProps {
  /** Id do evento (events.ts). */
  kind: string;
  driverName: string;
  vars: Record<string, string>;
}

function Backdrop({ from, to }: { from: string; to: string }) {
  return (
    <>
      <defs>
        <linearGradient id="scene-bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={from} />
          <stop offset="1" stopColor={to} />
        </linearGradient>
      </defs>
      <rect width={W} height={H} fill="url(#scene-bg)" />
    </>
  );
}

function Sign({ x, y, w, text, color = "#f4f1ea", bg = "#1c2a38" }: { x: number; y: number; w: number; text: string; color?: string; bg?: string }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={18} rx={4} fill={bg} />
      <text x={x + w / 2} y={y + 12.5} textAnchor="middle" fontSize={9} fontWeight={700} fill={color}>
        {text}
      </text>
    </g>
  );
}

function Interview({ driverName, vars }: Omit<SceneProps, "kind">) {
  const driver = looksFor(driverName);
  const host = looksFor(vars.midia ?? "host");
  return (
    <>
      <Backdrop from="#1b2540" to="#0f1424" />
      <circle cx={70} cy={10} r={60} fill="#5aa9ff" opacity={0.08} />
      <circle cx={250} cy={10} r={60} fill="#ff7a1a" opacity={0.08} />
      <Sign x={95} y={14} w={130} text={vars.midia ?? "Entrevista"} bg="#c43c3c" />
      <text x={160} y={46} textAnchor="middle" fontSize={7} fill="#9aa0a8" letterSpacing={2}>
        AO VIVO
      </text>
      <Figure x={110} y={128} color={PLAYER_COLOR} skin={driver.skin} hair={driver.hair} pose="sit" />
      <Figure x={214} y={128} color="#3b4a63" skin={host.skin} hair={host.hair} pose="sit" tie />
      {/* mesa */}
      <rect x={60} y={104} width={200} height={10} rx={3} fill="#8a6a48" />
      <rect x={72} y={114} width={176} height={40} fill="#6b5137" />
      <rect x={140} y={122} width={40} height={20} rx={3} fill="#1c2a38" />
      <text x={160} y={135} textAnchor="middle" fontSize={7} fontWeight={700} fill="#f4f1ea">
        TV
      </text>
      {/* microfones e capacete na mesa */}
      <line x1={130} y1={104} x2={124} y2={90} stroke="#555" strokeWidth={2} />
      <rect x={120} y={84} width={7} height={9} rx={3} fill="#222" />
      <line x1={190} y1={104} x2={196} y2={90} stroke="#555" strokeWidth={2} />
      <rect x={193} y={84} width={7} height={9} rx={3} fill="#222" />
      <circle cx={88} cy={97} r={8} fill={PLAYER_COLOR} stroke="#f4f1ea" strokeWidth={1} />
      <rect x={82} y={94} width={11} height={4} rx={2} fill="#1c2a38" />
      <rect x={232} y={96} width={14} height={8} rx={1} fill="#f4f1ea" />
    </>
  );
}

function Sponsor({ driverName, vars }: Omit<SceneProps, "kind">) {
  const boss = looksFor(driverName + "chefe");
  const exec = looksFor(vars.marca ?? "marca");
  return (
    <>
      <Backdrop from="#2a2f38" to="#1a1d22" />
      <rect x={0} y={130} width={W} height={40} fill="#20242b" />
      <Sign x={92} y={16} w={136} text={vars.marca ?? "Patrocinador"} bg="#2dd4bf" color="#0d2b27" />
      <rect x={240} y={44} width={50} height={36} rx={3} fill="#3b4048" />
      <path d="M246 74 l10 -12 l8 6 l14 -18" fill="none" stroke="#5fd38a" strokeWidth={2.5} />
      <Figure x={128} y={140} color={PLAYER_COLOR} skin={boss.skin} hair={boss.hair} pose="handRight" />
      <Figure x={192} y={140} color="#2d5a6b" skin={exec.skin} hair={exec.hair} pose="handLeft" tie />
      {/* contrato */}
      <rect x={146} y={146} width={28} height={18} rx={2} fill="#f4f1ea" transform="rotate(-6 160 155)" />
      <line x1={150} y1={152} x2={168} y2={150} stroke="#9aa0a8" strokeWidth={1} />
      <line x1={150} y1={156} x2={164} y2={155} stroke="#9aa0a8" strokeWidth={1} />
      <text x={160} y={48} textAnchor="middle" fontSize={22}>
        🤝
      </text>
    </>
  );
}

function RivalOffer({ driverName, vars }: Omit<SceneProps, "kind">) {
  const boss = looksFor(driverName + "chefe");
  const rival = looksFor(vars.equipe ?? "rival");
  const rivalColor = teamColor(vars.equipe ?? "");
  return (
    <>
      <Backdrop from="#2b2233" to="#15121b" />
      <rect x={20} y={20} width={60} height={40} rx={4} fill="#3a3045" />
      <rect x={240} y={20} width={60} height={40} rx={4} fill="#3a3045" />
      <Sign x={100} y={14} w={120} text={vars.equipe ?? "Equipe rival"} bg={rivalColor} color="#111" />
      <Figure x={100} y={130} color={PLAYER_COLOR} skin={boss.skin} hair={boss.hair} pose="sit" />
      <Figure x={222} y={130} color={rivalColor} skin={rival.skin} hair={rival.hair} pose="sit" shades tie />
      <rect x={60} y={104} width={200} height={10} rx={3} fill="#4a3b2e" />
      <rect x={72} y={114} width={176} height={40} fill="#3a2e24" />
      {/* maleta de dinheiro */}
      <rect x={140} y={84} width={40} height={22} rx={3} fill="#2f2a1f" stroke="#f2c94c" strokeWidth={1.5} />
      <rect x={154} y={79} width={12} height={6} rx={2} fill="none" stroke="#f2c94c" strokeWidth={1.5} />
      <text x={160} y={100} textAnchor="middle" fontSize={12} fontWeight={800} fill="#f2c94c">
        $
      </text>
    </>
  );
}

function Charity({ driverName }: Omit<SceneProps, "kind">) {
  const driver = looksFor(driverName);
  return (
    <>
      <Backdrop from="#7cc4f0" to="#cfe9f7" />
      <rect x={0} y={118} width={W} height={52} fill="#5f9f4f" />
      <rect x={0} y={128} width={W} height={18} fill="#3b4048" />
      {[30, 60, 250, 280].map((x, i) => (
        <g key={x}>
          <circle cx={x} cy={108} r={7} fill={looksFor(`fan${i}`).skin} />
          <rect x={x - 7} y={114} width={14} height={10} rx={4} fill={["#f472b6", "#5aa9ff", "#a3e635", "#c084fc"][i]} />
        </g>
      ))}
      <Sign x={110} y={14} w={100} text="Corrida do Bem" bg="#f472b6" />
      <text x={160} y={56} textAnchor="middle" fontSize={22}>
        ❤️
      </text>
      <Figure x={160} y={140} color={PLAYER_COLOR} skin={driver.skin} hair={driver.hair} pose="armsUp" helmet />
    </>
  );
}

function Simulator({ driverName }: Omit<SceneProps, "kind">) {
  const driver = looksFor(driverName);
  return (
    <>
      <Backdrop from="#14161c" to="#0b0c10" />
      <rect x={80} y={18} width={160} height={74} rx={6} fill="#1c2a38" stroke="#5aa9ff" strokeWidth={2} />
      <path d="M90 84 Q130 40 160 60 T230 30" fill="none" stroke="#3b4048" strokeWidth={10} />
      <path d="M90 84 Q130 40 160 60 T230 30" fill="none" stroke="#f4f1ea" strokeWidth={1} strokeDasharray="4 4" />
      <rect x={150} y={96} width={20} height={8} fill="#2a2e35" />
      <Figure x={150} y={150} color={PLAYER_COLOR} skin={driver.skin} hair={driver.hair} pose="sit" helmet />
      <rect x={120} y={146} width={70} height={8} rx={3} fill="#2a2e35" />
      <circle cx={186} cy={120} r={9} fill="none" stroke="#9aa0a8" strokeWidth={3} />
    </>
  );
}

function Fans({ driverName }: Omit<SceneProps, "kind">) {
  const driver = looksFor(driverName);
  return (
    <>
      <Backdrop from="#3a2a1f" to="#1d1611" />
      <Sign x={20} y={14} w={110} text="Tarde de autógrafos" bg="#f2c94c" color="#2b1d0e" />
      <Figure x={70} y={130} color={PLAYER_COLOR} skin={driver.skin} hair={driver.hair} pose="sit" />
      <rect x={30} y={104} width={100} height={10} rx={3} fill="#8a6a48" />
      <rect x={38} y={114} width={84} height={40} fill="#6b5137" />
      <rect x={92} y={96} width={18} height={10} fill="#f4f1ea" transform="rotate(-8 100 100)" />
      {[170, 210, 250, 290].map((x, i) => {
        const fan = looksFor(`fã${i}${driverName}`);
        return <Figure key={x} x={x} y={150} color={["#f472b6", "#5aa9ff", "#a3e635", "#c084fc"][i]} skin={fan.skin} hair={fan.hair} scale={0.8} />;
      })}
    </>
  );
}

function Generic() {
  return (
    <>
      <Backdrop from="#24282e" to="#15171b" />
      <text x={160} y={100} textAnchor="middle" fontSize={48}>
        📰
      </text>
    </>
  );
}

export default function Scene({ kind, driverName, vars }: SceneProps) {
  const props = { driverName, vars };
  const body = (() => {
    switch (kind) {
      case "entrevista":
        return <Interview {...props} />;
      case "patrocinio":
        return <Sponsor {...props} />;
      case "proposta-piloto":
        return <RivalOffer {...props} />;
      case "beneficente":
        return <Charity {...props} />;
      case "simulador":
        return <Simulator {...props} />;
      case "festa":
        return <Fans {...props} />;
      default:
        return <Generic />;
    }
  })();
  return (
    <svg className="scene" viewBox={`0 0 ${W} ${H}`} role="img" aria-hidden>
      <FigureDefs />
      {body}
    </svg>
  );
}
