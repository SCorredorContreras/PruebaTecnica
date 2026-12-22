import { useState } from "react";
import { postChat } from "../api/client";
import type { ChatMessage, ChatReply } from "../api/types";

// 5 preguntas con su respuesta = 10 mensajes, el máximo que acepta el backend.
const MAX_EXCHANGES = 5;

export type Exchange = { id: number; question: string } & (
  | { status: "pending" }
  | { status: "failed"; error: string }
  | { status: "answered"; reply: ChatReply }
);

const toHistory = (exchanges: Exchange[]): ChatMessage[] =>
  exchanges.flatMap((exchange) =>
    exchange.status === "answered"
      ? [
          { role: "user" as const, content: exchange.question },
          { role: "assistant" as const, content: exchange.reply.answer },
        ]
      : [],
  );

export function useChat() {
  const [exchanges, setExchanges] = useState<Exchange[]>([]);
  const isPending = exchanges.some((exchange) => exchange.status === "pending");

  async function ask(question: string) {
    if (isPending) return;
    const id = Date.now();
    const previous = exchanges.filter((exchange) => exchange.status === "answered");
    const finish = (result: Exchange) =>
      setExchanges((current) => current.map((exchange) => (exchange.id === id ? result : exchange)));

    setExchanges([...previous, { id, question, status: "pending" as const }].slice(-MAX_EXCHANGES));
    try {
      finish({ id, question, status: "answered", reply: await postChat(question, toHistory(previous)) });
    } catch (error) {
      finish({ id, question, status: "failed", error: (error as Error).message });
    }
  }

  return { exchanges, isPending, ask };
}
