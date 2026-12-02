import { Injectable, inject } from '@angular/core';
import { ChatConfig } from '../models/chat.model';
import { Message, MessageMeta, TokenUsage } from '../models/message.model';
import { repairJson, tryParseJson } from '../prompt/json-repair';
import {
  applyVariables,
  buildStepBackFinalPrompt,
  buildStepBackQuestion,
  buildSystemInstruction,
} from '../prompt/prompt-builder';
import { pickMostConsistent } from '../prompt/self-consistency';
import { GeminiApiService, GeminiContent, GeminiGenerationConfig, GeminiResult } from './gemini-api.service';

export interface RunResult {
  content: string;
  meta: MessageMeta;
}

/**
 * Orquesta una consulta según el Modo de Razonamiento:
 * Estándar y CoT = 1 llamada; Step-Back = 2 llamadas encadenadas;
 * Self-Consistency = N llamadas en paralelo + selección.
 */
@Injectable({ providedIn: 'root' })
export class PromptRunnerService {
  private readonly api = inject(GeminiApiService);

  async run(
    apiKey: string,
    config: ChatConfig,
    history: Message[],
    userPrompt: string,
    signal?: AbortSignal,
  ): Promise<RunResult> {
    const systemInstruction = buildSystemInstruction(config);
    const prompt = applyVariables(userPrompt, config.prompt.variables);
    const contents: GeminiContent[] = history
      .filter((m) => !m.meta?.error)
      .map((m) => ({ role: m.role, parts: [{ text: m.content }] }));
    const gen = this.generationConfig(config);
    const { model } = config.sampling;
    const baseMeta: MessageMeta = {
      reasoningMode: config.output.reasoningMode,
      model,
      temperature: config.sampling.temperature,
    };

    const call = (finalPrompt: string, g: GeminiGenerationConfig = gen) =>
      this.api.generate(
        apiKey,
        { model, systemInstruction, contents: [...contents, { role: 'user', parts: [{ text: finalPrompt }] }], generationConfig: g },
        signal,
      );

    switch (config.output.reasoningMode) {
      case 'STEP_BACK': {
        // Paso 1: pregunta general sin restricciones de formato JSON.
        const principlesGen: GeminiGenerationConfig = { ...gen, responseMimeType: undefined, responseJsonSchema: undefined };
        const step1 = await call(buildStepBackQuestion(prompt), principlesGen);
        const step2 = await call(buildStepBackFinalPrompt(prompt, step1.text));
        return this.finish(config, step2, {
          ...baseMeta,
          stepBackAnswer: step1.text,
          usage: sumUsage([step1.usage, step2.usage]),
          latencyMs: step1.latencyMs + step2.latencyMs,
        });
      }
      case 'SELF_CONSISTENCY': {
        const n = Math.max(2, Math.min(10, config.output.selfConsistencySamples));
        const results = await Promise.all(Array.from({ length: n }, () => call(prompt)));
        const texts = results.map((r) => this.postProcess(config, r.text).text);
        const pick = pickMostConsistent(texts);
        return this.finish(config, results[pick.index], {
          ...baseMeta,
          candidates: texts,
          chosenIndex: pick.index,
          agreement: pick.agreement,
          usage: sumUsage(results.map((r) => r.usage)),
          latencyMs: Math.max(...results.map((r) => r.latencyMs)),
        });
      }
      default: {
        const r = await call(prompt);
        return this.finish(config, r, { ...baseMeta, usage: r.usage, latencyMs: r.latencyMs });
      }
    }
  }

  private generationConfig(config: ChatConfig): GeminiGenerationConfig {
    const { sampling: s, output: o } = config;
    const g: GeminiGenerationConfig = {
      temperature: s.temperature,
      topP: s.topP,
      maxOutputTokens: s.maxOutputTokens,
    };
    if (s.topKEnabled) g.topK = s.topK;
    if (o.format === 'JSON') {
      g.responseMimeType = 'application/json';
      if (o.jsonSchema.trim() && tryParseJson(o.jsonSchema)) {
        g.responseJsonSchema = JSON.parse(o.jsonSchema);
      }
    }
    return g;
  }

  private postProcess(config: ChatConfig, text: string): { text: string; repaired?: boolean; valid?: boolean } {
    if (config.output.format !== 'JSON') return { text };
    if (config.output.jsonRepair) {
      const r = repairJson(text);
      return { text: r.text, repaired: r.repaired, valid: r.valid };
    }
    return { text, valid: tryParseJson(text) };
  }

  private finish(config: ChatConfig, r: GeminiResult, meta: MessageMeta): RunResult {
    const pp = this.postProcess(config, r.text);
    return {
      content: pp.text,
      meta: {
        ...meta,
        finishReason: r.finishReason,
        ...(config.output.format === 'JSON' ? { jsonRepaired: !!pp.repaired, jsonValid: !!pp.valid } : {}),
      },
    };
  }
}

function sumUsage(list: TokenUsage[]): TokenUsage {
  const sum = (k: keyof TokenUsage) => list.reduce((a, u) => a + (u[k] ?? 0), 0);
  return {
    promptTokens: sum('promptTokens'),
    outputTokens: sum('outputTokens'),
    thoughtsTokens: sum('thoughtsTokens'),
    totalTokens: sum('totalTokens'),
  };
}
