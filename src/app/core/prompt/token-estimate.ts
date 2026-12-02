import { ChatConfig } from '../models/chat.model';
import { applyVariables, buildStepBackQuestion, buildSystemInstruction } from './prompt-builder';

/**
 * Estimación LOCAL y aproximada de tokens (sin llamar a la API).
 * Regla práctica para Gemini: ~4 caracteres por token en español/inglés.
 * Para el número exacto se usa GeminiApiService.countTokens().
 */
export const CHARS_PER_TOKEN = 4;

export function estimateTokens(text: string): number {
  const t = text?.trim() ?? '';
  return t ? Math.ceil(t.length / CHARS_PER_TOKEN) : 0;
}

export interface TokenEstimate {
  /** Instrucciones armadas con toda la configuración (system instruction). */
  systemTokens: number;
  /** El mensaje que escribe el usuario (con variables reemplazadas). */
  promptTokens: number;
  /** Conversación previa que se reenvía en cada envío (0 en una charla nueva). */
  historyTokens: number;
  /** Lo que se manda en un envío: instrucciones + historial + mensaje. */
  perCall: number;
  /** Cuántas llamadas hace el modo de razonamiento elegido. */
  calls: number;
  /** Total de entrada sumando todas las llamadas (aprox.). */
  totalInput: number;
  /** Tope de respuesta por llamada (Max Output Tokens). */
  maxOutputPerCall: number;
}

/**
 * @param history Textos de los mensajes previos que se reenvían a Gemini
 *                (mismo criterio que PromptRunnerService: sin los mensajes con error).
 */
export function estimateRequest(config: ChatConfig, userPrompt: string, history: string[] = []): TokenEstimate {
  const systemTokens = estimateTokens(buildSystemInstruction(config));
  const prompt = applyVariables(userPrompt, config.prompt.variables);
  const promptTokens = estimateTokens(prompt);
  const historyTokens = history.reduce((acc, t) => acc + estimateTokens(t), 0);
  const perCall = systemTokens + historyTokens + promptTokens;
  const mode = config.output.reasoningMode;

  let calls = 1;
  let totalInput = perCall;
  if (mode === 'SELF_CONSISTENCY') {
    calls = Math.max(2, Math.min(10, config.output.selfConsistencySamples));
    totalInput = perCall * calls;
  } else if (mode === 'STEP_BACK') {
    calls = 2;
    // Paso 1: pregunta general. Paso 2: tarea + principios (no se conocen aún; se omiten).
    totalInput = systemTokens + historyTokens + estimateTokens(buildStepBackQuestion(prompt)) + perCall;
  }
  return { systemTokens, promptTokens, historyTokens, perCall, calls, totalInput, maxOutputPerCall: config.sampling.maxOutputTokens };
}
