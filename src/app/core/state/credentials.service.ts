import { Injectable, computed, inject, signal } from '@angular/core';
import { CredentialRepository } from '../data/repositories';
import { FALLBACK_MODELS, GeminiApiService, GeminiModelInfo } from '../gemini/gemini-api.service';
import { ProviderId } from '../models/credential.model';

/**
 * Estado de las credenciales del usuario. La key vive solo en el repositorio
 * (SQLite local) y en memoria; nunca se escribe en logs ni en exportaciones.
 */
@Injectable({ providedIn: 'root' })
export class CredentialsService {
  private readonly repo = inject(CredentialRepository);
  private readonly api = inject(GeminiApiService);

  private readonly key = signal<string>('');
  readonly hasKey = computed(() => !!this.key());
  readonly models = signal<GeminiModelInfo[]>(FALLBACK_MODELS);
  readonly modelsLoadedFromApi = signal(false);

  async load(provider: ProviderId = 'gemini'): Promise<void> {
    const c = await this.repo.get(provider);
    this.key.set(c?.apiKey ?? '');
    if (c?.apiKey) {
      this.refreshModels().catch(() => undefined);
    }
  }

  apiKey(): string {
    return this.key();
  }

  async save(apiKey: string, provider: ProviderId = 'gemini'): Promise<void> {
    const trimmed = apiKey.trim();
    await this.repo.save({ provider, apiKey: trimmed, updatedAt: new Date().toISOString() });
    this.key.set(trimmed);
    this.refreshModels().catch(() => undefined);
  }

  async remove(provider: ProviderId = 'gemini'): Promise<void> {
    await this.repo.delete(provider);
    this.key.set('');
    this.models.set(FALLBACK_MODELS);
    this.modelsLoadedFromApi.set(false);
  }

  /** Prueba una key (la guardada o una nueva) listando los modelos disponibles. */
  async test(apiKey = this.key()): Promise<GeminiModelInfo[]> {
    return this.api.listModels(apiKey.trim());
  }

  async refreshModels(): Promise<void> {
    if (!this.key()) return;
    const list = await this.api.listModels(this.key());
    if (list.length) {
      this.models.set(list);
      this.modelsLoadedFromApi.set(true);
    }
  }
}
