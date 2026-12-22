import { ChatPanel } from "./chat/ChatPanel";
import { Dashboard } from "./components/Dashboard";
import { Header } from "./components/Header";
import { useChartRange } from "./hooks/useChartRange";

export function App() {
  const chartRange = useChartRange();
  return (
    <>
      <Header />
      <div className="layout">
        <Dashboard chartRange={chartRange} />
        <ChatPanel onShowInChart={chartRange.showInChart} />
      </div>
    </>
  );
}
