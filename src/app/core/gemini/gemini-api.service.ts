import { Injectable } from '@angular/core';
import { TokenUsage } from '../models/message.model';

/**
 * Cliente mínimo de la API REST de Gemini (generativelanguage v1beta).
 * Usa fetch directo para no depender de SDKs y funcionar igual en web y Android.
 * La API key viaja en el header `x-goog-api-key` (nunca en la URL ni en logs).
 */
export const GEMINI_BASE_URL = 'https://generativelanguage.googleapis.com/v1beta';

export interface GeminiContent {
  role: 'user' | 'model';
  parts: { text: string }[];
}

export interface GeminiGenerationConfig {
  temperature?: number;
  topP?: number;
  topK?: number;
  maxOutputTokens?: number;
  responseMimeType?: string;
  responseJsonSchema?: unknown;
}

export interface GeminiRequest {
  model: string;
  systemInstruction?: string;
  contents: GeminiContent[];
  generationConfig: GeminiGenerationConfig;
}

export interface GeminiResult {
  text: string;
  finishReason?: string;
  usage: TokenUsage;
  latencyMs: number;
}

export interface GeminiModelInfo {
  id: string; // ej. gemini-2.5-flash
  displayName: string;
  inputTokenLimit?: number;
  outputTokenLimit?: number;
}

export class GeminiApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

/** Modelos por defecto si todavía no se pudo consultar la lista real con la API key. */
export const FALLBACK_MODELS: GeminiModelInfo[] = [
  { id: 'gemini-2.5-pro', displayName: 'Gemini 2.5 Pro' },
  { id: 'gemini-2.5-flash', displayName: 'Gemini 2.5 Flash' },
  { id: 'gemini-2.5-flash-lite', displayName: 'Gemini 2.5 Flash-Lite' },
];

@Injectable({ providedIn: 'root' })
export class GeminiApiService {
  async generate(apiKey: string, req: GeminiRequest, signal?: AbortSignal): Promise<GeminiResult> {
    const body: Record<string, unknown> = {
      contents: req.contents,
      generationConfig: req.generationConfig,
    };
    if (req.systemInstruction?.trim()) {
      body['systemInstruction'] = { parts: [{ text: req.systemInstruction }] };
    }
    const started = performance.now();
    const res = await fetch(`${GEMINI_BASE_URL}/models/${encodeURIComponent(req.model)}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      body: JSON.stringify(body),
      signal,
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new GeminiApiError(json?.error?.message ?? `Error HTTP ${res.status}`, res.status);
    }
    const cand = json?.candidates?.[0];
    const text = (cand?.content?.parts ?? [])
      .filter((p: { thought?: boolean }) => !p.thought)
      .map((p: { text?: string }) => p.text ?? '')
      .join('');
    if (!text && json?.promptFeedback?.blockReason) {
      throw new GeminiApiError(`Prompt bloqueado: ${json.promptFeedback.blockReason}`, 400);
    }
    const u = json?.usageMetadata ?? {};
    return {
      text,
      finishReason: cand?.finishReason,
      usage: {
        promptTokens: u.promptTokenCount,
        outputTokens: u.candidatesTokenCount,
        thoughtsTokens: u.thoughtsTokenCount,
        totalTokens: u.totalTokenCount,
      },
      latencyMs: Math.round(performance.now() - started),
    };
  }

  /** Cuenta exacta de tokens de entrada de un request (no genera respuesta ni consume cuota de generación). */
  async countTokens(apiKey: string, req: GeminiRequest, signal?: AbortSignal): Promise<number> {
    const generateContentRequest: Record<string, unknown> = {
      model: `models/${req.model}`,
      contents: req.contents,
    };
    if (req.systemInstruction?.trim()) {
      generateContentRequest['systemInstruction'] = { parts: [{ text: req.systemInstruction }] };
    }
    const res = await fetch(`${GEMINI_BASE_URL}/models/${encodeURIComponent(req.model)}:countTokens`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      body: JSON.stringify({ generateContentRequest }),
      signal,
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new GeminiApiError(json?.error?.message ?? `Error HTTP ${res.status}`, res.status);
    }
    return Number(json.totalTokens ?? 0);
  }

  /** Lista los modelos que soportan generateContent. Sirve también para validar la API key. */
  async listModels(apiKey: string): Promise<GeminiModelInfo[]> {
    const res = await fetch(`${GEMINI_BASE_URL}/models?pageSize=1000`, {
      headers: { 'x-goog-api-key': apiKey },
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new GeminiApiError(json?.error?.message ?? `Error HTTP ${res.status}`, res.status);
    }
    return (json.models ?? [])
      .filter(
        (m: { name: string; supportedGenerationMethods?: string[] }) =>
          m.name.includes('gemini') && m.supportedGenerationMethods?.includes('generateContent'),
      )
      .map((m: { name: string; displayName?: string; inputTokenLimit?: number; outputTokenLimit?: number }) => ({
        id: m.name.replace(/^models\//, ''),
        displayName: m.displayName ?? m.name,
        inputTokenLimit: m.inputTokenLimit,
        outputTokenLimit: m.outputTokenLimit,
      }))
      .sort((a: GeminiModelInfo, b: GeminiModelInfo) => a.id.localeCompare(b.id));
  }
}
