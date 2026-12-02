/**
 * Selección de la respuesta más consistente entre N muestras.
 * 1) Extrae la "respuesta final" de cada muestra (tras "Respuesta final:" si existe).
 * 2) Votación por mayoría sobre la respuesta normalizada.
 * 3) Si no hay mayoría clara, elige la muestra con mayor similitud promedio (Jaccard) con las demás.
 */
export interface ConsistencyPick {
  index: number;
  agreement: number; // 0..1
}

export function extractFinalAnswer(text: string): string {
  const m = text.match(/respuesta final\s*:\s*([\s\S]+)$/i) ?? text.match(/final answer\s*:\s*([\s\S]+)$/i);
  return (m ? m[1] : text).trim();
}

function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokens(text: string): Set<string> {
  return new Set(normalize(text).split(' ').filter(Boolean));
}

function jaccard(a: Set<string>, b: Set<string>): number {
  if (!a.size && !b.size) return 1;
  let inter = 0;
  for (const t of a) if (b.has(t)) inter++;
  return inter / (a.size + b.size - inter);
}

export function pickMostConsistent(samples: string[]): ConsistencyPick {
  if (samples.length <= 1) return { index: 0, agreement: 1 };
  const finals = samples.map(extractFinalAnswer);
  const norm = finals.map(normalize);

  const counts = new Map<string, number[]>();
  norm.forEach((n, i) => counts.set(n, [...(counts.get(n) ?? []), i]));
  const best = [...counts.values()].sort((a, b) => b.length - a.length)[0];
  if (best.length > 1) {
    return { index: best[0], agreement: best.length / samples.length };
  }

  const sets = finals.map(tokens);
  let bestIdx = 0;
  let bestScore = -1;
  sets.forEach((s, i) => {
    const others = sets.filter((_, j) => j !== i);
    const score = others.reduce((acc, o) => acc + jaccard(s, o), 0) / others.length;
    if (score > bestScore) {
      bestScore = score;
      bestIdx = i;
    }
  });
  return { index: bestIdx, agreement: Math.round(bestScore * 100) / 100 };
}
