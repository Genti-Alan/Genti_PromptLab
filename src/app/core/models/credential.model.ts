/** Proveedores de modelos soportados. Hoy solo Gemini; la tabla está pensada para más. */
export type ProviderId = 'gemini';

export interface Credential {
  provider: ProviderId;
  apiKey: string;
  updatedAt: string;
}

export function maskApiKey(key: string): string {
  if (!key) return '';
  if (key.length <= 8) return '••••';
  return `${key.slice(0, 4)}••••${key.slice(-4)}`;
}
