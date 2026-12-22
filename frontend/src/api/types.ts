/** Fechas ISO sin zona horaria, en hora de Colombia: "2026-02-10T15:27:00". */
export type Timestamp = string;

export type TimeRange = { start: Timestamp; end: Timestamp };

export type Summary = {
  count: number;
  mean: number | null;
  maximum: number | null;
  maximum_at: Timestamp | null;
};

export type SeriesPoint = {
  timestamp: Timestamp;
  value: number | null;
  expected: number | null;
};

export type Incident = {
  start: Timestamp;
  end: Timestamp;
  worst_at: Timestamp;
  drop_pct: number;
  duration_minutes: number;
};

export type Coverage = { first: Timestamp; last: Timestamp; gaps: TimeRange[] };

export type ChatMessage = { role: "user" | "assistant"; content: string };

export type JsonValue = string | number | boolean | null | JsonValue[] | JsonObject;
export type JsonObject = { [key: string]: JsonValue };

export type ChatSource = { tool: string; arguments: JsonObject; result: JsonObject };

export type ChatReply = { answer: string; sources: ChatSource[] };
