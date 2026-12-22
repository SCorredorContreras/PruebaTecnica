import type { Incident } from "../api/types";

export const findWorstIncident = (incidents: Incident[]) =>
  incidents.reduce<Incident | null>(
    (worst, incident) => (worst && worst.drop_pct >= incident.drop_pct ? worst : incident),
    null,
  );
