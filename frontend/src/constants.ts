// Los valores están en :root de styles.css.
export const COLORS = {
  actual: "var(--text)",
  expected: "var(--expected)",
  incident: "var(--orange)",
  incidentFill: "var(--incident-fill)",
  grid: "var(--line)",
  axis: "var(--muted)",
};

/** Sensibilidad de la alarma: caída mínima, en %, para contar como incidente. */
export const SENSITIVITIES = [
  { label: "Alta", dropPct: 20 },
  { label: "Media", dropPct: 25 },
  { label: "Normal", dropPct: 30 },
];
export const DEFAULT_DROP_PCT = 30; // el que usa el chat

export const SLOW_REPLY_MS = 6000;

export const TEXTS = {
  title: "Disponibilidad de tiendas",
  actual: "Real",
  expected: "Esperado",
  incident: "Incidente",
  noLine: "Sin línea = sin monitoreo",
  noMonitoring: "Sin monitoreo",
  allDays: "Todo",
  sensitivity: "Sensibilidad de la alarma",
  sensitivityHint: "Más sensible detecta más caídas, pero también más falsas alarmas. El chat usa 30\u00a0%.",
  loading: "Cargando…",
  chatPending: "Consultando datos…",
  chatSlow: "Está tardando más de lo normal, sigo consultando…",
  retry: "Reintentar",
  showInChart: "Ver en la gráfica",
  worstDrop: "Peor caída",
  footnote: "La métrica es un total agregado; no identifica tiendas. Se asume que mide tiendas visibles.",
};
