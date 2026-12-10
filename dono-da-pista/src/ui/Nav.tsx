// Menu das telas: abas no topo no computador, barra fixa embaixo no celular.

export type Tab = "hoje" | "pilotos" | "oficina" | "campeonatos" | "sede";

const ICONS: Record<Tab, JSX.Element> = {
  hoje: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M3 10h18M8 3v4m8-4v4" />
    </>
  ),
  pilotos: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21a8 8 0 0 1 16 0" />
    </>
  ),
  oficina: <path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-.6-.6-2.4 2.6-2.6Z" />,
  campeonatos: (
    <>
      <path d="M8 4h8v5a4 4 0 0 1-8 0V4Z" />
      <path d="M8 6H5a3 3 0 0 0 3 4m8-4h3a3 3 0 0 1-3 4M12 13v4m-4 3h8l-1-3H9l-1 3Z" />
    </>
  ),
  sede: <path d="M4 21V9l8-5 8 5v12M9 21v-6h6v6M3 21h18" />,
};

export const TAB_LABELS: Record<Tab, string> = {
  hoje: "Hoje",
  pilotos: "Pilotos",
  oficina: "Oficina",
  campeonatos: "Campeonatos",
  sede: "Sede",
};

export default function Nav({ tab, onChange, alerts }: { tab: Tab; onChange: (t: Tab) => void; alerts: Partial<Record<Tab, boolean>> }) {
  return (
    <nav className="nav">
      {(Object.keys(TAB_LABELS) as Tab[]).map((t) => (
        <button key={t} className={t === tab ? "active" : ""} onClick={() => onChange(t)} aria-current={t === tab ? "page" : undefined}>
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            {ICONS[t]}
          </svg>
          <span>{TAB_LABELS[t]}</span>
          {alerts[t] && <i className="dot" aria-label="tem novidade" />}
        </button>
      ))}
    </nav>
  );
}
