import { Chat } from '../models/chat.model';
import { Message } from '../models/message.model';
import { buildSystemInstruction } from '../prompt/prompt-builder';

/**
 * Exportación de una charla para documentar el experimento.
 * Las credenciales NO forman parte de Chat ni de Message, así que nunca pueden
 * filtrarse por acá.
 */
export function exportChatJson(chat: Chat, messages: Message[]): string {
  return JSON.stringify({ exportedAt: new Date().toISOString(), chat, messages }, null, 2);
}

export function exportChatMarkdown(chat: Chat, messages: Message[]): string {
  const s = chat.config.sampling;
  const o = chat.config.output;
  const lines = [
    `# ${chat.name}`,
    '',
    `- **Objetivo:** ${chat.goal || '—'}`,
    `- **Versión:** ${chat.version}`,
    `- **Evaluación:** ${chat.evaluation ?? 'sin evaluar'}`,
    chat.evaluationNotes ? `- **Notas:** ${chat.evaluationNotes}` : '',
    '',
    '## Parámetros',
    '',
    `| Modelo | Temperatura | Top-K | Top-P | Max tokens | Razonamiento | Longitud | Formato |`,
    `|---|---|---|---|---|---|---|---|`,
    `| ${s.model} | ${s.temperature} | ${s.topKEnabled ? s.topK : 'off'} | ${s.topP} | ${s.maxOutputTokens} | ${o.reasoningMode} | ${o.length} | ${o.format} |`,
    '',
    '## System instruction',
    '',
    '```',
    buildSystemInstruction(chat.config),
    '```',
    '',
    '## Conversación',
    '',
  ];
  for (const m of messages) {
    lines.push(`### ${m.role === 'user' ? 'Usuario' : 'Modelo'} (v${m.configVersion})`, '');
    if (m.meta?.stepBackAnswer) lines.push('> **Step-Back (principios):**', '>', ...m.meta.stepBackAnswer.split('\n').map((l) => `> ${l}`), '');
    lines.push(m.meta?.error ? `**Error:** ${m.meta.error}` : m.content, '');
  }
  return lines.filter((l, i, arr) => !(l === '' && arr[i - 1] === '')).join('\n');
}

export function downloadText(filename: string, text: string, mime: string): void {
  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function slugify(text: string): string {
  return (
    text
      .toLowerCase()
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'charla'
  );
}
