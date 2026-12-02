import { ChatConfig } from '../models/chat.model';
import { findUndefinedVariables } from '../prompt/prompt-builder';

/**
 * Reglas de compatibilidad entre parámetros (sección 6 de la especificación).
 * Función pura: recibe la config y devuelve los problemas encontrados.
 * `error` bloquea el envío; `warning` solo informa.
 */
export type IssueLevel = 'error' | 'warning' | 'info';

export interface ConfigIssue {
  id: string;
  level: IssueLevel;
  message: string;
  /** Corrección automática sugerida (la UI muestra un botón "Aplicar"). */
  fix?: { label: string; apply: (c: ChatConfig) => void };
}

export const SELF_CONSISTENCY_MIN_TEMP = 0.7;
export const COT_MIN_TOKENS = 150;

/** Busca en el JSON Schema una propiedad de razonamiento ubicada antes de la respuesta final. */
export function schemaHasReasoningFirst(schemaText: string): boolean {
  try {
    const schema = JSON.parse(schemaText);
    const keys = Object.keys(schema?.properties ?? {});
    const reasoningIdx = keys.findIndex((k) => /reason|razon|thought|pensamiento|steps|pasos|analysis|analisis/i.test(k));
    const answerIdx = keys.findIndex((k) => /answer|respuesta|result|final|output|salida/i.test(k));
    if (reasoningIdx < 0) return false;
    // Si el schema define propertyOrdering (Gemini), manda ese orden.
    const order: string[] | undefined = schema.propertyOrdering;
    if (order?.length) {
      const r = order.findIndex((k) => k === keys[reasoningIdx]);
      const a = answerIdx >= 0 ? order.findIndex((k) => k === keys[answerIdx]) : Infinity;
      return r >= 0 && r < a;
    }
    return answerIdx < 0 || reasoningIdx < answerIdx;
  } catch {
    return false;
  }
}

export function validateConfig(c: ChatConfig): ConfigIssue[] {
  const issues: ConfigIssue[] = [];
  const { sampling: s, output: o, prompt: p } = c;

  // Regla 1: CoT + Temperatura → sugerir 0.0
  if (o.reasoningMode === 'COT' && s.temperature > 0) {
    issues.push({
      id: 'cot-temp',
      level: 'warning',
      message: 'Con razonamiento paso a paso (CoT) se recomienda Temperatura 0.0 para respuestas deterministas.',
      fix: { label: 'Fijar 0.0', apply: (x) => (x.sampling.temperature = 0) },
    });
  }

  // Regla 2: Self-Consistency exige temperatura alta
  if (o.reasoningMode === 'SELF_CONSISTENCY' && s.temperature < SELF_CONSISTENCY_MIN_TEMP) {
    issues.push({
      id: 'sc-temp',
      level: 'error',
      message: `Self-Consistency necesita variedad entre respuestas: la Temperatura debe ser ≥ ${SELF_CONSISTENCY_MIN_TEMP}.`,
      fix: { label: `Fijar ${SELF_CONSISTENCY_MIN_TEMP}`, apply: (x) => (x.sampling.temperature = SELF_CONSISTENCY_MIN_TEMP) },
    });
  }
  if (o.reasoningMode === 'SELF_CONSISTENCY' && (o.selfConsistencySamples < 2 || o.selfConsistencySamples > 10)) {
    issues.push({ id: 'sc-n', level: 'error', message: 'Self-Consistency requiere entre 2 y 10 muestras (N).' });
  }

  // Regla 3: CoT + JSON → el schema debe tener razonamiento antes de la respuesta
  if (o.reasoningMode === 'COT' && o.format === 'JSON') {
    if (!o.jsonSchema.trim()) {
      issues.push({
        id: 'cot-json-noschema',
        level: 'warning',
        message: 'CoT + JSON: agregá un JSON Schema con un campo de razonamiento antes del campo de respuesta final.',
        fix: {
          label: 'Usar schema de ejemplo',
          apply: (x) =>
            (x.output.jsonSchema = JSON.stringify(
              {
                type: 'object',
                properties: { razonamiento: { type: 'string' }, respuesta: { type: 'string' } },
                required: ['razonamiento', 'respuesta'],
                propertyOrdering: ['razonamiento', 'respuesta'],
              },
              null,
              2,
            )),
        },
      });
    } else if (!schemaHasReasoningFirst(o.jsonSchema)) {
      issues.push({
        id: 'cot-json-order',
        level: 'warning',
        message: 'CoT + JSON: el JSON Schema debería tener un campo de razonamiento (ej. "razonamiento") ANTES del campo de respuesta.',
      });
    }
  }

  // Regla 4: CoT + longitud muy corta
  if (o.reasoningMode === 'COT' && o.length === 'TWEET') {
    issues.push({
      id: 'cot-tweet',
      level: 'error',
      message: 'CoT no es compatible con "Formato tweet": el razonamiento consume el espacio antes de llegar a la respuesta.',
      fix: { label: 'Usar 1 párrafo', apply: (x) => (x.output.length = 'ONE_PARAGRAPH') },
    });
  }
  if (o.reasoningMode === 'COT' && s.maxOutputTokens < COT_MIN_TOKENS) {
    issues.push({
      id: 'cot-tokens',
      level: 'warning',
      message: `CoT con un límite menor a ${COT_MIN_TOKENS} tokens probablemente corte la respuesta antes del final.`,
      fix: { label: 'Subir a 1024', apply: (x) => (x.sampling.maxOutputTokens = 1024) },
    });
  }

  // Validaciones de rango y formato
  if (o.format === 'JSON' && o.jsonSchema.trim()) {
    try {
      JSON.parse(o.jsonSchema);
    } catch {
      issues.push({ id: 'schema-invalid', level: 'error', message: 'El JSON Schema no es un JSON válido.' });
    }
  }
  if (s.maxOutputTokens < 1) {
    issues.push({ id: 'tokens-min', level: 'error', message: 'El límite de tokens debe ser mayor a 0.' });
  }

  const undefinedVars = findUndefinedVariables(
    [p.purpose, p.role, p.context, p.positiveInstructions, p.restrictions],
    p.variables,
  );
  if (undefinedVars.length) {
    issues.push({
      id: 'vars-undefined',
      level: 'info',
      message: `Etiquetas sin variable definida: ${undefinedVars.map((v) => `{${v}}`).join(', ')}.`,
    });
  }

  return issues;
}

export function hasBlockingIssues(issues: ConfigIssue[]): boolean {
  return issues.some((i) => i.level === 'error');
}
