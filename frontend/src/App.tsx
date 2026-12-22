import { useState } from "react";
import type { TimeRange } from "./api/types";
import { ChatPanel } from "./chat/ChatPanel";
import { Dashboard } from "./components/Dashboard";
import { Header } from "./components/Header";
import { DEFAULT_DROP_PCT } from "./constants";
import { useChartRange } from "./hooks/useChartRange";

export function App() {
  const chartRange = useChartRange();
  const [dropPct, setDropPct] = useState(DEFAULT_DROP_PCT);

  // El chat siempre usa la sensibilidad normal: la gráfica debe coincidir con lo que dijo.
  function showChatAnswer(range: TimeRange) {
    setDropPct(DEFAULT_DROP_PCT);
    chartRange.showInChart(range);
  }

  return (
    <>
      <Header />
      <div className="layout">
        <Dashboard chartRange={chartRange} dropPct={dropPct} onDropPctChange={setDropPct} />
        <ChatPanel onShowInChart={showChatAnswer} />
      </div>
    </>
  );
}
