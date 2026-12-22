import type { ChatMessage, ChatReply, Coverage, Incident, SeriesPoint, Summary, TimeRange } from "./types";

const CONNECTION_ERROR = "No hay conexión con el servidor. Revisa tu red y vuelve a intentar.";

async function readErrorMessage(response: Response): Promise<string> {
  const body = await response.json().catch(() => null);
  return typeof body?.detail === "string" ? body.detail : `El servidor respondió con el error ${response.status}.`;
}

async function requestJson<T>(path: string, options: RequestInit): Promise<T> {
  const response = await fetch(path, options).catch((error: unknown) => {
    if (options.signal?.aborted) throw error;
    throw new Error(CONNECTION_ERROR);
  });
  if (!response.ok) throw new Error(await readErrorMessage(response));
  return response.json();
}

/** Sin rango, el backend usa todo el periodo con datos. */
function withRange(path: string, range: TimeRange | null): string {
  return range ? `${path}?${new URLSearchParams(range)}` : path;
}

export const getSummary = (range: TimeRange | null, signal: AbortSignal) =>
  requestJson<Summary>(withRange("/api/summary", range), { signal });

export const getSeries = (range: TimeRange | null, signal: AbortSignal) =>
  requestJson<SeriesPoint[]>(withRange("/api/series", range), { signal });

export const getIncidents = (dropPct: number, signal: AbortSignal) =>
  requestJson<Incident[]>(`/api/incidents?drop_pct=${dropPct}`, { signal });

export const getCoverage = (signal: AbortSignal) => requestJson<Coverage>("/api/coverage", { signal });

export const postChat = (message: string, history: ChatMessage[]) =>
  requestJson<ChatReply>("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message, history }),
  });
