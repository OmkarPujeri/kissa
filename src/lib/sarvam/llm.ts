import { sarvamFetch, sarvamHeaders, SarvamError } from "./client";

export type ChatModel = "sarvam-105b" | "sarvam-105b-conversations";

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface ChatCompletionInput {
  model: ChatModel;
  messages: ChatMessage[];
  maxTokens?: number;
  reasoningEffort?: `low` | `medium` | `high` | null;
  temperature?: number;
}

export interface ChatCompletionResult {
  content: string;
  requestId: string | undefined;
}

export async function chatCompletion({
  model,
  messages,
  maxTokens = 1024,
  reasoningEffort,
  temperature,
}: ChatCompletionInput): Promise<ChatCompletionResult> {
  const body: Record<string, unknown> = {
    model,
    messages,
    max_tokens: maxTokens,
  };
  if (temperature !== undefined) body.temperature = temperature;
  // sarvam-105b reasons by default and eats the output budget; disable unless asked.
  // sarvam-105b-conversations rejects the parameter entirely.
  if (model === "sarvam-105b") body.reasoning_effort = reasoningEffort === undefined ? null : reasoningEffort;

  const res = await sarvamFetch("/v2/chat/completions", {
    method: "POST",
    headers: sarvamHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(body),
  });

  const data = (await res.json()) as {
    choices?: { message?: { content?: string | null } }[];
    request_id?: string;
  };
  const content = data.choices?.[0]?.message?.content;
  if (typeof content !== "string") {
    throw new SarvamError("Sarvam chat completion returned no content", res.status, undefined, data.request_id);
  }
  return { content, requestId: data.request_id };
}
