import { useEffect, useState } from "react";
import { getHealth } from "./api/client";

type HealthState =
  | { kind: "loading" }
  | { kind: "error"; message: string }
  | { kind: "ok"; status: string };

function HealthStatus({ health }: { health: HealthState }) {
  switch (health.kind) {
    case "loading":
      return <p role="status">Conectando con el backend…</p>;
    case "error":
      return <p role="alert">Error: {health.message}</p>;
    case "ok":
      return <p role="status">Backend: {health.status}</p>;
  }
}

export function App() {
  const [health, setHealth] = useState<HealthState>({ kind: "loading" });

  useEffect(() => {
    getHealth()
      .then(({ status }) => setHealth({ kind: "ok", status }))
      .catch((error: Error) => setHealth({ kind: "error", message: error.message }));
  }, []);

  return (
    <main>
      <h1>Disponibilidad de tiendas</h1>
      <HealthStatus health={health} />
    </main>
  );
}
