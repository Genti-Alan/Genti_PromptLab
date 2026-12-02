import { pickMostConsistent } from './self-consistency';

describe('pickMostConsistent', () => {
  it('elige por mayoría usando la respuesta final', () => {
    const r = pickMostConsistent(['bla. Respuesta final: 42', 'otro. Respuesta final: 41', 'x. Respuesta final: 42.']);
    expect(r.index).toBe(0);
    expect(r.agreement).toBeCloseTo(2 / 3);
  });
  it('sin mayoría, elige la más parecida al resto', () => {
    const r = pickMostConsistent(['el gato negro duerme', 'el gato negro come', 'un avión vuela']);
    expect([0, 1]).toContain(r.index);
  });
});
