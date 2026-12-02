import { repairJson } from './json-repair';

describe('repairJson', () => {
  it('no toca JSON válido', () => {
    expect(repairJson('{"a":1}')).toEqual({ text: '{"a":1}', valid: true, repaired: false });
  });
  it('quita bloques de código markdown', () => {
    expect(repairJson('```json\n{"a":1}\n```').valid).toBe(true);
  });
  it('cierra strings, objetos y arrays truncados', () => {
    const r = repairJson('{"razonamiento": "paso 1", "lista": [1, 2, {"x": "trunc');
    expect(r.valid).toBe(true);
    expect(JSON.parse(r.text).lista[2].x).toBe('trunc');
  });
  it('elimina una clave sin valor al final', () => {
    const r = repairJson('{"a": 1, "b"');
    expect(JSON.parse(r.text)).toEqual({ a: 1 });
  });
});
