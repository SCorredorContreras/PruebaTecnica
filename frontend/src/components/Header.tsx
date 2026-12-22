import type { Coverage } from "../api/types";
import { TEXTS } from "../constants";
import type { RequestState } from "../hooks/useRequest";
import { formatDateTime } from "../lib/dates";
import { RequestBlock } from "./RequestBlock";

export function Header({ coverage }: { coverage: RequestState<Coverage> }) {
  return (
    <header className="header">
      <h1>{TEXTS.title}</h1>
      <RequestBlock request={coverage}>
        {({ first, last }) => (
          <p className="muted">
            Datos de {last.slice(0, 4)}: del {formatDateTime(first)} al {formatDateTime(last)}, hora de Colombia
          </p>
        )}
      </RequestBlock>
    </header>
  );
}
