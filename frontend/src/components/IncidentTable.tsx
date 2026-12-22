import type { Incident } from "../api/types";
import { TEXTS } from "../constants";
import { formatDateTime } from "../lib/dates";
import { formatDuration, formatPercent } from "../lib/format";

type Props = { incidents: Incident[]; isMonitored: boolean; onSelect: (incident: Incident) => void };

export function IncidentTable({ incidents, isMonitored, onSelect }: Props) {
  if (incidents.length === 0) {
    return (
      <p className="notice">
        {isMonitored ? "No hubo incidentes en este rango." : `${TEXTS.noMonitoring}: no se puede saber si hubo incidentes.`}
      </p>
    );
  }
  return (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            <th scope="col">Inicio</th>
            <th scope="col">Fin</th>
            <th scope="col">Duración</th>
            <th scope="col">{TEXTS.worstDrop}</th>
          </tr>
        </thead>
        <tbody>
          {incidents.map((incident) => (
            // El botón da acceso por teclado; su clic burbujea hasta la fila.
            <tr key={incident.start} onClick={() => onSelect(incident)}>
              <td>
                <button type="button" className="row-button" title="Ver este día en la gráfica">
                  {formatDateTime(incident.start)}
                </button>
              </td>
              <td>{formatDateTime(incident.end)}</td>
              <td>{formatDuration(incident.duration_minutes)}</td>
              <td>−{formatPercent(incident.drop_pct)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
