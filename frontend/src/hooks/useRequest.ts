import { useCallback, useEffect, useState } from "react";

export type RequestState<T> =
  | { kind: "loading" }
  | { kind: "error"; message: string; retry: () => void }
  | { kind: "ok"; data: T };

/** `load` debe ser estable (useCallback o función de módulo): al cambiar, se vuelve a pedir.
 * Con `keepPrevious`, los datos anteriores siguen visibles mientras llegan los nuevos. */
export function useRequest<T>(load: (signal: AbortSignal) => Promise<T>, keepPrevious = false): RequestState<T> {
  const [state, setState] = useState<RequestState<T>>({ kind: "loading" });
  const [attempt, setAttempt] = useState(0);
  const retry = useCallback(() => setAttempt((current) => current + 1), []);

  useEffect(() => {
    const controller = new AbortController();
    setState((current) => (keepPrevious && current.kind === "ok" ? current : { kind: "loading" }));
    load(controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setState({ kind: "ok", data });
      })
      .catch((error: Error) => {
        if (!controller.signal.aborted) setState({ kind: "error", message: error.message, retry });
      });
    return () => controller.abort();
  }, [load, attempt, retry, keepPrevious]);

  return state;
}
