import { useState } from "react";
import { CATEGORIES } from "./engine/content";
import { categoryIndex, sponsorshipVaultCap } from "./engine/economy";
import type { OfflineReport } from "./engine/save";
import type { CategoryId, GameState } from "./engine/types";
import { clearOfflineReport, getOfflineReport, useGame } from "./store";
import { useToast } from "./ui/act";
import NewsToast from "./ui/modals/NewsToast";
import OfflineModal from "./ui/modals/OfflineModal";
import ProposalModal from "./ui/modals/ProposalModal";
import YearEndModal from "./ui/modals/YearEndModal";
import Nav, { type Tab } from "./ui/Nav";
import ChampionshipsScreen from "./ui/screens/ChampionshipsScreen";
import DriversScreen from "./ui/screens/DriversScreen";
import GarageScreen from "./ui/screens/GarageScreen";
import HQScreen from "./ui/screens/HQScreen";
import TodayScreen from "./ui/screens/TodayScreen";
import TopBar from "./ui/TopBar";
import { useMediaQuery } from "./ui/useMediaQuery";

/** Pontinhos no menu: avisam o que pede atenção sem abrir a tela. */
function tabAlerts(state: GameState): Partial<Record<Tab, boolean>> {
  const vault = sponsorshipVaultCap(state);
  const canMoveUp = state.drivers.some((d) => d.maxCategory > categoryIndex(d.category) && CATEGORIES[categoryIndex(d.category) + 1]);
  return {
    sede: !state.managers.patrocinio && vault > 0 && state.sponsorship.pending >= vault * 0.95,
    pilotos: state.drivers.length < state.driverSlots || canMoveUp,
  };
}

export default function App() {
  const state = useGame();
  const toast = useToast();
  const mobile = useMediaQuery("(max-width: 899px)");
  const [tab, setTab] = useState<Tab>("hoje");
  const [garageDriver, setGarageDriver] = useState<string | null>(null);
  const [championship, setChampionship] = useState<CategoryId | null>(null);
  const [offline, setOffline] = useState<OfflineReport | null>(() => getOfflineReport());
  // Anos fechados antes de abrir o jogo aparecem no resumo offline, não na cerimônia.
  const [seenYear, setSeenYear] = useState(() => state.lastYear?.year ?? 0);
  const closeOffline = () => {
    clearOfflineReport();
    setOffline(null);
  };
  const yearToShow = !offline && state.lastYear && state.lastYear.year > seenYear && state.lastYear.results.length > 0 ? state.lastYear : null;

  const go = (t: Tab) => {
    setTab(t);
    window.scrollTo({ top: 0 });
  };

  return (
    <div className={`app ${mobile ? "mobile" : ""}`}>
      <TopBar state={state} />
      <Nav tab={tab} onChange={go} alerts={tabAlerts(state)} />
      <main className="screen">
        {tab === "hoje" && (
          <TodayScreen
            state={state}
            onOpenChampionship={(c) => {
              setChampionship(c);
              go("campeonatos");
            }}
            onOpenNews={() => go("sede")}
          />
        )}
        {tab === "pilotos" && (
          <DriversScreen
            state={state}
            onOpenGarage={(id) => {
              setGarageDriver(id);
              go("oficina");
            }}
          />
        )}
        {tab === "oficina" && <GarageScreen state={state} driverId={garageDriver} onSelect={setGarageDriver} />}
        {tab === "campeonatos" && <ChampionshipsScreen state={state} category={championship} onSelect={setChampionship} />}
        {tab === "sede" && <HQScreen state={state} />}
      </main>
      {toast && (
        <div key={toast.id} className="toast">
          {toast.text}
        </div>
      )}
      <NewsToast state={state} />
      {offline && <OfflineModal report={offline} onClose={closeOffline} />}
      {!offline && yearToShow && <YearEndModal state={state} year={yearToShow} onClose={() => setSeenYear(yearToShow.year)} />}
      {!offline && !yearToShow && <ProposalModal state={state} />}
    </div>
  );
}
