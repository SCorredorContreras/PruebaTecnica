// Los valores están en :root de styles.css.
export const COLORS = {
  actual: "var(--text)",
  expected: "var(--expected)",
  incident: "var(--orange)",
  incidentFill: "var(--incident-fill)",
  grid: "var(--line)",
  axis: "var(--muted)",
};

export const SLOW_REPLY_MS = 6000;

export const TEXTS = {
  title: "Disponibilidad de tiendas",
  actual: "Real",
  expected: "Esperado",
  incident: "Incidente",
  noLine: "Sin línea = sin monitoreo",
  noMonitoring: "Sin monitoreo",
  allDays: "Todo",
  loading: "Cargando…",
  chatPending: "Consultando datos…",
  chatSlow: "Está tardando más de lo normal, sigo consultando…",
  retry: "Reintentar",
  showInChart: "Ver en la gráfica",
  worstDrop: "Peor caída",
  footnote: "La métrica es un total agregado; no identifica tiendas. Se asume que mide tiendas visibles.",
};
