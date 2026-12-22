import { ChatPanel } from "./chat/ChatPanel";
import { Dashboard } from "./components/Dashboard";

export function App() {
  return (
    <div className="layout">
      <Dashboard />
      <ChatPanel />
    </div>
  );
}
