import { ChatPanel } from "./chat/ChatPanel";
import { Dashboard } from "./components/Dashboard";
import { useChartRange } from "./hooks/useChartRange";

export function App() {
  const chartRange = useChartRange();
  return (
    <div className="layout">
      <Dashboard chartRange={chartRange} />
      <ChatPanel onShowInChart={chartRange.showInChart} />
    </div>
  );
}
