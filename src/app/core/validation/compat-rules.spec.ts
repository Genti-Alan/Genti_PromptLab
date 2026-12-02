import { defaultChatConfig } from '../models/chat.model';
import { hasBlockingIssues, schemaHasReasoningFirst, validateConfig } from './compat-rules';

describe('compat-rules', () => {
  it('CoT con temperatura > 0 sugiere 0.0 y el fix la aplica', () => {
    const c = defaultChatConfig();
    c.output.reasoningMode = 'COT';
    const issue = validateConfig(c).find((i) => i.id === 'cot-temp')!;
    issue.fix!.apply(c);
    expect(c.sampling.temperature).toBe(0);
  });

  it('Self-Consistency con temperatura baja bloquea el envío', () => {
    const c = defaultChatConfig();
    c.output.reasoningMode = 'SELF_CONSISTENCY';
    c.sampling.temperature = 0;
    expect(hasBlockingIssues(validateConfig(c))).toBe(true);
  });

  it('CoT + tweet es error, CoT + pocos tokens es advertencia', () => {
    const c = defaultChatConfig();
    c.output.reasoningMode = 'COT';
    c.sampling.temperature = 0;
    c.output.length = 'TWEET';
    c.sampling.maxOutputTokens = 100;
    const ids = validateConfig(c).map((i) => `${i.id}:${i.level}`);
    expect(ids).toContain('cot-tweet:error');
    expect(ids).toContain('cot-tokens:warning');
  });

  it('detecta si el schema tiene razonamiento antes de la respuesta', () => {
    expect(schemaHasReasoningFirst('{"properties":{"razonamiento":{},"respuesta":{}}}')).toBe(true);
    expect(schemaHasReasoningFirst('{"properties":{"respuesta":{},"razonamiento":{}}}')).toBe(false);
    expect(schemaHasReasoningFirst('{"properties":{"respuesta":{}}}')).toBe(false);
  });
});
