import { defaultChatConfig } from '../models/chat.model';
import { applyVariables, buildSystemInstruction, findUndefinedVariables } from './prompt-builder';

describe('prompt-builder', () => {
  it('reemplaza variables conocidas y deja intactas las desconocidas', () => {
    expect(applyVariables('Hola {nombre}, {otra}', [{ key: 'nombre', value: 'Ana' }])).toBe('Hola Ana, {otra}');
  });

  it('detecta etiquetas sin variable definida', () => {
    expect(findUndefinedVariables(['{a} y {b}'], [{ key: 'a', value: '1' }])).toEqual(['b']);
  });

  it('arma el system instruction en orden lógico', () => {
    const c = defaultChatConfig();
    c.prompt.purpose = 'Resumir';
    c.prompt.role = 'Editor';
    c.prompt.restrictions = 'No inventar';
    c.output.reasoningMode = 'COT';
    const s = buildSystemInstruction(c);
    expect(s.indexOf('## Rol')).toBeLessThan(s.indexOf('## Propósito'));
    expect(s.indexOf('## Propósito')).toBeLessThan(s.indexOf('## Qué NO hacer'));
    expect(s).toContain('paso a paso');
    expect(s).toContain('Markdown');
  });

  it('incluye el JSON Schema cuando el formato es JSON', () => {
    const c = defaultChatConfig();
    c.output.format = 'JSON';
    c.output.jsonSchema = '{"type":"object"}';
    expect(buildSystemInstruction(c)).toContain('{"type":"object"}');
  });
});
