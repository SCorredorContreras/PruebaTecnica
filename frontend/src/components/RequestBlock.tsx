import type { ReactNode } from "react";
import { TEXTS } from "../constants";
import type { RequestState } from "../hooks/useRequest";

type Props<T> = { request: RequestState<T>; children: (data: T) => ReactNode };

export function RequestBlock<T>({ request, children }: Props<T>) {
  switch (request.kind) {
    case "loading":
      return <p className="notice" role="status">{TEXTS.loading}</p>;
    case "error":
      return (
        <div className="notice" role="alert">
          <p>{request.message}</p>
          <button type="button" onClick={request.retry}>{TEXTS.retry}</button>
        </div>
      );
    case "ok":
      return children(request.data);
  }
}
