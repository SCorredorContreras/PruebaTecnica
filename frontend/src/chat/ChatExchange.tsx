import { useEffect, useState } from "react";
import type { ChatReply, TimeRange } from "../api/types";
import { SLOW_REPLY_MS, TEXTS } from "../constants";
import { findChartRange } from "../lib/chartRange";
import { keepPercentTogether } from "../lib/format";
import { SourceDetails } from "./SourceDetails";
import type { Exchange } from "./useChat";

type ShowInChart = (range: TimeRange) => void;
type Props = { exchange: Exchange; onRetry: (question: string) => void; onShowInChart: ShowInChart };

function Answer({ reply, onShowInChart }: { reply: ChatReply; onShowInChart: ShowInChart }) {
  const range = findChartRange(reply.sources);
  return (
    <>
      <p>{keepPercentTogether(reply.answer)}</p>
      {range && <button type="button" onClick={() => onShowInChart(range)}>{TEXTS.showInChart}</button>}
      <SourceDetails sources={reply.sources} />
    </>
  );
}

function Pending() {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), SLOW_REPLY_MS);
    return () => clearTimeout(timer);
  }, []);
  return <p className="muted">{slow ? TEXTS.chatSlow : TEXTS.chatPending}</p>;
}

function Reply({ exchange, onRetry, onShowInChart }: Props) {
  switch (exchange.status) {
    case "pending":
      return <Pending />;
    case "failed":
      return (
        <>
          <p>{exchange.error}</p>
          <button type="button" onClick={() => onRetry(exchange.question)}>{TEXTS.retry}</button>
        </>
      );
    case "answered":
      return <Answer reply={exchange.reply} onShowInChart={onShowInChart} />;
  }
}

export function ChatExchange(props: Props) {
  return (
    <article className="exchange">
      <p className="question">{props.exchange.question}</p>
      {/* La key vuelve a montar la respuesta al cambiar de estado, para que entre con su transición. */}
      <div className="reply" key={props.exchange.status}>
        <Reply {...props} />
      </div>
    </article>
  );
}
