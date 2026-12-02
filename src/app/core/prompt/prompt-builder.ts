import { ChatConfig, OutputFormat, OutputLength, PromptVariable } from '../models/chat.model';

/**
 * Funciones puras que convierten la configuración de una charla en el
 * `system_instruction` que se envía a Gemini. Sin dependencias de Angular,
 * para poder testearlas y reutilizarlas (por ejemplo, en un backend).
 */

const LENGTH_TEXT: Record<OutputLength, string | null> = {
  TWEET: 'Respondé en formato tweet: como máximo 280 caracteres.',
  ONE_PARAGRAPH: 'Respondé en un solo párrafo.',
  THREE_PARAGRAPHS: 'Respondé en aproximadamente tres párrafos.',
  UNLIMITED: null,
};

const FORMAT_TEXT: Record<OutputFormat, string> = {
  PLAIN: 'Respondé en texto plano, sin Markdown ni ningún otro marcado.',
  MARKDOWN: 'Respondé usando Markdown. Usá bloques de código con el lenguaje indicado cuando incluyas código fuente.',
  XML: 'Respondé únicamente con XML bien formado, sin texto adicional fuera del XML.',
  JSON: 'Respondé únicamente con JSON válido, sin texto adicional ni bloques de código.',
};

export const COT_INSTRUCTION =
  'Antes de dar la respuesta final, pensá el problema paso a paso y mostrá tu razonamiento. ' +
  'Terminá con una línea que empiece con "Respuesta final:".';

export const COT_JSON_INSTRUCTION =
  'Antes de la respuesta final, razoná paso a paso dentro del campo de razonamiento del JSON ' +
  '(que debe ir antes del campo de respuesta).';

/** Reemplaza `{clave}` por su valor. Las claves desconocidas quedan intactas. */
export function applyVariables(text: string, variables: PromptVariable[]): string {
  if (!text || !variables.length) return text;
  const map = new Map(variables.filter((v) => v.key.trim()).map((v) => [v.key.trim(), v.value]));
  return text.replace(/\{([^{}\s]+)\}/g, (match, key: string) => (map.has(key) ? map.get(key)! : match));
}

/** Lista las etiquetas `{clave}` usadas en los textos que no tienen variable definida. */
export function findUndefinedVariables(texts: string[], variables: PromptVariable[]): string[] {
  const defined = new Set(variables.map((v) => v.key.trim()).filter(Boolean));
  const found = new Set<string>();
  for (const t of texts) {
    for (const m of (t ?? '').matchAll(/\{([A-Za-z_][\w.-]*)\}/g)) {
      if (!defined.has(m[1])) found.add(m[1]);
    }
  }
  return [...found];
}

function section(title: string, body: string | null | undefined): string | null {
  const b = body?.trim();
  return b ? `## ${title}\n${b}` : null;
}

/**
 * Concatena los campos modulares en orden lógico:
 * Rol → Propósito → Contexto → Tono → Qué hacer → Qué no hacer → Ejemplos →
 * Razonamiento → Longitud → Formato.
 */
export function buildSystemInstruction(config: ChatConfig): string {
  const { prompt: p, output: o } = config;

  const examples = p.fewShot
    .filter((e) => e.input.trim() || e.output.trim())
    .map((e, i) => `<ejemplo_${i + 1}>\nEntrada: ${e.input.trim()}\nSalida: ${e.output.trim()}\n</ejemplo_${i + 1}>`)
    .join('\n');

  const reasoning =
    o.reasoningMode === 'COT' ? (o.format === 'JSON' ? COT_JSON_INSTRUCTION : COT_INSTRUCTION) : null;

  const formatLines = [FORMAT_TEXT[o.format]];
  if (o.format === 'JSON' && o.jsonSchema.trim()) {
    formatLines.push(`El JSON debe cumplir este JSON Schema:\n${o.jsonSchema.trim()}`);
  }

  const parts = [
    section('Rol', p.role),
    section('Propósito', p.purpose),
    section('Contexto', p.context),
    section('Tono y estilo', p.tones.length ? `Usá un tono ${p.tones.join(', ').toLowerCase()}.` : null),
    section('Qué hacer', p.positiveInstructions),
    section('Qué NO hacer', p.restrictions),
    section('Ejemplos', examples ? `Seguí el patrón de estos ejemplos:\n${examples}` : null),
    section('Razonamiento', reasoning),
    section('Longitud de la respuesta', LENGTH_TEXT[o.length]),
    section('Formato de salida', formatLines.join('\n')),
  ].filter((x): x is string => !!x);

  return applyVariables(parts.join('\n\n'), p.variables);
}

/** Primer paso de Step-Back: una pregunta general sobre principios. */
export function buildStepBackQuestion(userPrompt: string): string {
  return (
    'Antes de resolver la tarea concreta, retrocedé un paso. ' +
    '¿Cuáles son los principios, conceptos o conocimientos generales más relevantes para abordar una tarea como la siguiente? ' +
    'Respondé solo con esos principios, de forma concisa, sin resolver la tarea.\n\n' +
    `Tarea:\n${userPrompt}`
  );
}

/** Segundo paso de Step-Back: la tarea concreta con los principios como contexto. */
export function buildStepBackFinalPrompt(userPrompt: string, principles: string): string {
  return `Principios generales relevantes (usalos como contexto):\n${principles.trim()}\n\nTarea:\n${userPrompt}`;
}
