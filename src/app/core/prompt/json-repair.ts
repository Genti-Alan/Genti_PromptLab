/**
 * Reparación best-effort de JSON truncado o con ruido (típico cuando la
 * respuesta se corta por el límite de tokens). No es un parser completo:
 * quita bloques ``` , recorta texto antes/después del JSON, cierra strings,
 * elimina comas colgantes y cierra los corchetes/llaves abiertos.
 */
export interface JsonRepairResult {
  text: string;
  valid: boolean;
  repaired: boolean;
}

export function tryParseJson(text: string): boolean {
  try {
    JSON.parse(text);
    return true;
  } catch {
    return false;
  }
}

export function repairJson(input: string): JsonRepairResult {
  const original = input ?? '';
  if (tryParseJson(original)) return { text: original, valid: true, repaired: false };

  let s = original.trim();
  // 1. Bloques de código markdown.
  s = s.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '').trim();
  // 2. Texto antes del primer { o [.
  const start = s.search(/[{[]/);
  if (start > 0) s = s.slice(start);
  if (tryParseJson(s)) return { text: s, valid: true, repaired: true };

  // 3. Recorrer y llevar la pila de apertura.
  const stack: string[] = [];
  let inString = false;
  let escaped = false;
  let lastSafe = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (c === '\\') escaped = true;
      else if (c === '"') inString = false;
      continue;
    }
    if (c === '"') inString = true;
    else if (c === '{' || c === '[') stack.push(c);
    else if (c === '}' || c === ']') {
      stack.pop();
      if (stack.length === 0) {
        lastSafe = i + 1;
        break; // JSON completo; lo que sigue es ruido
      }
    }
  }

  if (lastSafe > 0) {
    const cut = s.slice(0, lastSafe);
    if (tryParseJson(cut)) return { text: cut, valid: true, repaired: true };
  }

  let out = s;
  if (inString) {
    if (escaped) out = out.slice(0, -1);
    out += '"';
  }
  // Quitar restos incompletos al final: comas, dos puntos o claves sin valor.
  out = out.replace(/[,:\s]+$/, '');
  if (stack[stack.length - 1] === '{') {
    // Clave sin valor al final: `, "clave"` o `{ "clave"`.
    out = out.replace(/,\s*"[^"]*"\s*$/, '').replace(/\{\s*"[^"]*"\s*$/, '{');
  }
  for (let i = stack.length - 1; i >= 0; i--) {
    out = out.replace(/,\s*$/, '');
    out += stack[i] === '{' ? '}' : ']';
  }
  // Comas colgantes antes de cerrar.
  out = out.replace(/,\s*([}\]])/g, '$1');

  const valid = tryParseJson(out);
  return { text: valid ? JSON.stringify(JSON.parse(out), null, 2) : original, valid, repaired: valid };
}
