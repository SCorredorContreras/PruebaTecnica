import { TEXTS } from "../constants";

export function ChartLegend() {
  return (
    <ul className="legend">
      <li><span className="swatch swatch-actual" />{TEXTS.actual}</li>
      <li><span className="swatch swatch-expected" />{TEXTS.expected}</li>
      <li><span className="swatch swatch-incident" />{TEXTS.incident}</li>
      <li className="muted">{TEXTS.noLine}</li>
    </ul>
  );
}
