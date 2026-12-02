import { defaultChatConfig } from '../models/chat.model';
import { estimateRequest, estimateTokens } from './token-estimate';

describe('token-estimate', () => {
  it('aproxima 4 caracteres por token', () => {
    expect(estimateTokens('')).toBe(0);
    expect(estimateTokens('abcdefgh')).toBe(2);
  });
  it('multiplica por N en Self-Consistency', () => {
    const c = defaultChatConfig();
    c.output.reasoningMode = 'SELF_CONSISTENCY';
    c.output.selfConsistencySamples = 3;
    const e = estimateRequest(c, 'Hola mundo, ¿cómo estás?');
    expect(e.calls).toBe(3);
    expect(e.totalInput).toBe(e.perCall * 3);
  });
  it('Step-Back hace 2 llamadas', () => {
    const c = defaultChatConfig();
    c.output.reasoningMode = 'STEP_BACK';
    expect(estimateRequest(c, 'x').calls).toBe(2);
  });
  it('suma el historial de una charla iniciada', () => {
    const c = defaultChatConfig();
    const sin = estimateRequest(c, '');
    const con = estimateRequest(c, '', ['abcdefgh', 'abcd']);
    expect(con.historyTokens).toBe(3);
    expect(con.perCall).toBe(sin.perCall + 3);
  });
});
