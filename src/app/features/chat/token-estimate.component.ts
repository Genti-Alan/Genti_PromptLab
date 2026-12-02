import { DecimalPipe } from '@angular/common';
import { Component, inject, input, signal } from '@angular/core';
import { ButtonModule } from 'primeng/button';
import { GeminiApiService } from '../../core/gemini/gemini-api.service';
import { Chat } from '../../core/models/chat.model';
import { Message } from '../../core/models/message.model';
import { applyVariables, buildSystemInstruction } from '../../core/prompt/prompt-builder';
import { TokenEstimate, estimateRequest } from '../../core/prompt/token-estimate';
import { CredentialsService } from '../../core/state/credentials.service';
import { InfoHintComponent } from '../shared/info-hint.component';

/**
 * Contador de tokens reutilizable (mismo componente en todas las pantallas):
 * - Charla nueva: arriba del cuadro del primer prompt (configuración + mensaje).
 * - Charla iniciada: en el panel de Configuración (configuración + historial).
 * Se recalcula en cada cambio (estimación local) y permite pedir el número exacto a Gemini.
 */
@Component({
  selector: 'app-token-estimate',
  imports: [DecimalPipe, ButtonModule, InfoHintComponent],
  template: `
    @let e = estimate();
    <div class="tokens">
      <i class="pi pi-calculator"></i>
      <span>
        <strong>≈ {{ e.perCall | number }} tokens</strong>
        {{ history().length ? 'por envío con esta configuración' : 'para procesar la configuración' }}
        <span class="muted">
          (instrucciones {{ e.systemTokens | number }}@if (history().length) { + historial {{ e.historyTokens | number }}}@if (prompt() || !history().length) { + mensaje {{ e.promptTokens | number }}} @else { + tu próximo mensaje})
        </span>
        @if (e.calls > 1) {
          <span class="muted">
            · se envía {{ e.calls }} veces: ≈ {{ e.totalInput | number }} en total
          </span>
        }
        <span class="muted"> · respuesta de hasta {{ e.maxOutputPerCall | number }}{{ e.calls > 1 ? ' por envío' : '' }}</span>
      </span>
      <app-info-hint key="tokenEstimate" />

      @if (exactFor() === signature()) {
        <span class="exact"><i class="pi pi-check-circle"></i> Exacto según Gemini: {{ exact() | number }}</span>
      } @else if (credentials.hasKey()) {
        <p-button
          label="Calcular exacto"
          size="small"
          [text]="true"
          [loading]="counting()"
          (onClick)="countExact()"
        />
      }
      @if (error()) {
        <span class="err">{{ error() }}</span>
      }
    </div>
  `,
  styles: `
    .tokens { font-size: .8rem; line-height: 1.7; color: var(--p-text-color); padding: .25rem .75rem .4rem; }
    .tokens > .pi-calculator { color: var(--p-primary-color); margin-right: .35rem; vertical-align: middle; }
    .exact, p-button { margin-left: .5rem; }
    .muted { color: var(--p-text-muted-color); }
    .exact { color: var(--p-green-600); display: inline-flex; vertical-align: middle; gap: .25rem; align-items: center; }
    .err { color: var(--p-red-500); display: block; }
    :host ::ng-deep .p-button-sm { padding: .1rem .4rem; font-size: .8rem; }
  `,
})
export class TokenEstimateComponent {
  readonly chat = input.required<Chat>();
  readonly prompt = input<string>('');
  /** Mensajes previos de la charla (se reenvían en cada envío). Vacío en una charla nueva. */
  readonly history = input<Message[]>([]);

  protected readonly credentials = inject(CredentialsService);
  private readonly api = inject(GeminiApiService);

  protected readonly exact = signal(0);
  protected readonly exactFor = signal<string | null>(null);
  protected readonly counting = signal(false);
  protected readonly error = signal<string | null>(null);

  /** La config se edita "in place", así que se recalcula en cada detección de cambios (es barato). */
  protected estimate(): TokenEstimate {
    return estimateRequest(this.chat().config, this.prompt(), this.historyTexts());
  }

  /** Mismo criterio que PromptRunnerService: los mensajes con error no se reenvían. */
  private historyMessages(): Message[] {
    return this.history().filter((m) => !m.meta?.error);
  }
  private historyTexts(): string[] {
    return this.historyMessages().map((m) => m.content);
  }

  /** Identifica qué se contó exacto; si cambia algo, se vuelve a mostrar la estimación. */
  protected signature(): string {
    const c = this.chat().config;
    return `${c.sampling.model}\u0000${buildSystemInstruction(c)}\u0000${this.history().length}\u0000${applyVariables(this.prompt(), c.prompt.variables)}`;
  }

  async countExact(): Promise<void> {
    const c = this.chat().config;
    const sig = this.signature();
    this.counting.set(true);
    this.error.set(null);
    try {
      const prompt = applyVariables(this.prompt(), c.prompt.variables).trim() || ' ';
      const total = await this.api.countTokens(this.credentials.apiKey(), {
        model: c.sampling.model,
        systemInstruction: buildSystemInstruction(c),
        contents: [
          ...this.historyMessages().map((m) => ({ role: m.role, parts: [{ text: m.content }] })),
          { role: 'user' as const, parts: [{ text: prompt }] },
        ],
        generationConfig: {},
      });
      this.exact.set(total);
      this.exactFor.set(sig);
    } catch (e) {
      this.error.set(`No se pudo calcular: ${e instanceof Error ? e.message : e}`);
    } finally {
      this.counting.set(false);
    }
  }
}
