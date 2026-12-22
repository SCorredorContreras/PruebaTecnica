import { TEXTS } from "../constants";
import { SourceDetails } from "./SourceDetails";
import type { Exchange } from "./useChat";

type Props = { exchange: Exchange; onRetry: (question: string) => void };

function Reply({ exchange, onRetry }: Props) {
  switch (exchange.status) {
    case "pending":
      return <p className="muted">Consultando datos…</p>;
    case "failed":
      return (
        <>
          <p>{exchange.error}</p>
          <button type="button" onClick={() => onRetry(exchange.question)}>{TEXTS.retry}</button>
        </>
      );
    case "answered":
      return (
        <>
          <p>{exchange.reply.answer}</p>
          <SourceDetails sources={exchange.reply.sources} />
        </>
      );
  }
}

export function ChatExchange({ exchange, onRetry }: Props) {
  return (
    <article className="exchange">
      <p className="question">{exchange.question}</p>
      <Reply exchange={exchange} onRetry={onRetry} />
    </article>
  );
}
