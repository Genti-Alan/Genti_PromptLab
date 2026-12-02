/**
 * Modelos de dominio. No dependen de Angular, SQLite ni de la API de Gemini:
 * son la "moneda común" entre la UI, los repositorios y los servicios.
 */

export type Evaluation = 'OK' | 'NOT_OK' | 'SOMETIMES_OK';

export type Tone =
  | 'Confrontativo'
  | 'Descriptivo'
  | 'Directo'
  | 'Formal'
  | 'Humorístico'
  | 'Influyente'
  | 'Informal'
  | 'Inspirador'
  | 'Persuasivo';

export const TONES: Tone[] = [
  'Confrontativo',
  'Descriptivo',
  'Directo',
  'Formal',
  'Humorístico',
  'Influyente',
  'Informal',
  'Inspirador',
  'Persuasivo',
];

export type ReasoningMode = 'STANDARD' | 'COT' | 'STEP_BACK' | 'SELF_CONSISTENCY';
export type OutputLength = 'TWEET' | 'ONE_PARAGRAPH' | 'THREE_PARAGRAPHS' | 'UNLIMITED';
export type OutputFormat = 'PLAIN' | 'MARKDOWN' | 'XML' | 'JSON';

export interface FewShotExample {
  input: string;
  output: string;
}

export interface PromptVariable {
  key: string;
  value: string;
}

export interface SamplingConfig {
  model: string;
  temperature: number; // 0.0 - 1.0
  topKEnabled: boolean;
  topK: number; // 1 - 40
  topP: number; // 0.0 - 1.0
  maxOutputTokens: number;
}

export interface PromptConfig {
  purpose: string;
  role: string;
  tones: Tone[];
  context: string;
  positiveInstructions: string;
  restrictions: string;
  fewShot: FewShotExample[];
  variables: PromptVariable[];
}

export interface OutputConfig {
  reasoningMode: ReasoningMode;
  selfConsistencySamples: number; // N para Self-Consistency
  length: OutputLength;
  format: OutputFormat;
  jsonSchema: string; // texto crudo pegado por el usuario
  jsonRepair: boolean;
}

/** Configuración completa y única de una charla. */
export interface ChatConfig {
  sampling: SamplingConfig;
  prompt: PromptConfig;
  output: OutputConfig;
}

export interface Chat {
  id: string;
  name: string; // max 64
  goal: string; // max 128
  version: number;
  evaluation: Evaluation | null;
  evaluationNotes: string;
  config: ChatConfig;
  createdAt: string; // ISO
  updatedAt: string; // ISO
}

/** Lo que muestra el sidebar: liviano, sin la config completa. */
export interface ChatSummary {
  id: string;
  name: string;
  model: string;
  updatedAt: string;
}

export const NAME_MAX = 64;
export const GOAL_MAX = 128;

export const DEFAULT_MODEL = 'gemini-2.5-flash';

export function defaultChatConfig(): ChatConfig {
  return {
    sampling: {
      model: DEFAULT_MODEL,
      temperature: 0.7,
      topKEnabled: false,
      topK: 40,
      topP: 0.95,
      maxOutputTokens: 2048,
    },
    prompt: {
      purpose: '',
      role: '',
      tones: [],
      context: '',
      positiveInstructions: '',
      restrictions: '',
      fewShot: [],
      variables: [],
    },
    output: {
      reasoningMode: 'STANDARD',
      selfConsistencySamples: 3,
      length: 'UNLIMITED',
      format: 'MARKDOWN',
      jsonSchema: '',
      jsonRepair: false,
    },
  };
}

export function newChatDraft(): Chat {
  const now = new Date().toISOString();
  return {
    id: crypto.randomUUID(),
    name: 'Nueva charla',
    goal: '',
    version: 1,
    evaluation: null,
    evaluationNotes: '',
    config: defaultChatConfig(),
    createdAt: now,
    updatedAt: now,
  };
}

/** Mezcla una config guardada (posiblemente de una versión vieja) con los defaults actuales. */
export function normalizeChatConfig(raw: Partial<ChatConfig> | null | undefined): ChatConfig {
  const d = defaultChatConfig();
  return {
    sampling: { ...d.sampling, ...(raw?.sampling ?? {}) },
    prompt: { ...d.prompt, ...(raw?.prompt ?? {}) },
    output: { ...d.output, ...(raw?.output ?? {}) },
  };
}
