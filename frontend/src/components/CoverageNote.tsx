import type { Coverage } from "../api/types";
import type { RequestState } from "../hooks/useRequest";
import { formatDateTime } from "../lib/dates";
import { RequestBlock } from "./RequestBlock";

export function CoverageNote({ coverage }: { coverage: RequestState<Coverage> }) {
  return (
    <RequestBlock request={coverage}>
      {({ first, last }) => (
        <p className="coverage">
          Datos de {last.slice(0, 4)}: del {formatDateTime(first)} al {formatDateTime(last)}, hora de Colombia
        </p>
      )}
    </RequestBlock>
  );
}
