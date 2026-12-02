import { ReasoningMode } from './chat.model';

export type MessageRole = 'user' | 'model';

export interface TokenUsage {
  promptTokens?: number;
  outputTokens?: number;
  thoughtsTokens?: number;
  totalTokens?: number;
}

/** Información extra de cómo se generó una respuesta (para documentar el experimento). */
export interface MessageMeta {
  reasoningMode?: ReasoningMode;
  model?: string;
  temperature?: number;
  /** Step-Back: respuesta a la pregunta general sobre principios. */
  stepBackAnswer?: string;
  /** Self-Consistency: todas las respuestas candidatas y la elegida. */
  candidates?: string[];
  chosenIndex?: number;
  agreement?: number; // 0..1
  /** JSON: si se reparó la respuesta y si es válida. */
  jsonRepaired?: boolean;
  jsonValid?: boolean;
  usage?: TokenUsage;
  latencyMs?: number;
  finishReason?: string;
  error?: string;
}

export interface Message {
  id: string;
  chatId: string;
  role: MessageRole;
  content: string;
  /** Versión de la configuración de la charla con la que se generó el mensaje. */
  configVersion: number;
  meta: MessageMeta;
  createdAt: string;
}
