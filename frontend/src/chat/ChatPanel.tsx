import { type FormEvent, useEffect, useRef, useState } from "react";
import type { TimeRange } from "../api/types";
import { ChatExchange } from "./ChatExchange";
import { useChat } from "./useChat";

const MAX_MESSAGE_LENGTH = 500;
const SUGGESTED_QUESTIONS = [
  "¿Cuál fue la peor caída?",
  "Compara el 9 y el 10 de febrero",
  "¿Cuántas tiendas había el 5 de febrero a las 3 am?",
  "¿Qué tienda falló más?",
];

export function ChatPanel({ onShowInChart }: { onShowInChart: (range: TimeRange) => void }) {
  const { exchanges, isPending, ask } = useChat();
  const [draft, setDraft] = useState("");
  const logRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight });
  }, [exchanges]);

  function submit(event: FormEvent) {
    event.preventDefault();
    const question = draft.trim();
    if (!question || isPending) return;
    setDraft("");
    void ask(question);
  }

  return (
    <aside className="card chat" aria-labelledby="chat-title">
      <h2 id="chat-title">Pregunta a los datos</h2>
      <div className="chat-log" ref={logRef} role="log" aria-label="Conversación" tabIndex={0}>
        {exchanges.length === 0 && (
          <p className="muted">Escribe una pregunta sobre estas fechas o elige una de las sugeridas.</p>
        )}
        {exchanges.map((exchange) => (
          <ChatExchange key={exchange.id} exchange={exchange} onRetry={ask} onShowInChart={onShowInChart} />
        ))}
      </div>
      <ul className="suggestions" aria-label="Preguntas sugeridas">
        {SUGGESTED_QUESTIONS.map((question) => (
          <li key={question}>
            <button type="button" disabled={isPending} onClick={() => ask(question)}>{question}</button>
          </li>
        ))}
      </ul>
      <form className="chat-form" onSubmit={submit}>
        <input
          type="text"
          aria-label="Tu pregunta"
          placeholder="Escribe tu pregunta"
          maxLength={MAX_MESSAGE_LENGTH}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
        />
        <button type="submit" className="primary" aria-label="Enviar pregunta" disabled={isPending || !draft.trim()}>
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
            <path d="M12 19V5M6 11l6-6 6 6" fill="none" stroke="currentColor" strokeWidth="2.5" />
          </svg>
        </button>
      </form>
    </aside>
  );
}
