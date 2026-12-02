import { DecimalPipe } from '@angular/common';
import { Component, computed, inject, input } from '@angular/core';
import { MessageService } from 'primeng/api';
import { AccordionModule } from 'primeng/accordion';
import { ButtonModule } from 'primeng/button';
import { TagModule } from 'primeng/tag';
import { TooltipModule } from 'primeng/tooltip';
import { OutputFormat } from '../../core/models/chat.model';
import { Message } from '../../core/models/message.model';
import { MarkdownPipe } from '../shared/markdown.pipe';

const MODE_LABEL: Record<string, string> = {
  STANDARD: 'Estándar',
  COT: 'CoT',
  STEP_BACK: 'Step-Back',
  SELF_CONSISTENCY: 'Self-Consistency',
};

@Component({
  selector: 'app-message-bubble',
  imports: [MarkdownPipe, TagModule, ButtonModule, TooltipModule, AccordionModule, DecimalPipe],
  template: `
    @let m = message();
    <div class="msg" [class.user]="m.role === 'user'" [class.model]="m.role === 'model'">
      @if (m.role === 'user') {
        <div class="bubble">{{ m.content }}</div>
      } @else {
        @if (m.meta.error) {
          <div class="error"><i class="pi pi-exclamation-triangle"></i> {{ m.meta.error }}</div>
        } @else {
          @if (m.meta.stepBackAnswer) {
            <p-accordion styleClass="extra">
              <p-accordion-panel value="sb">
                <p-accordion-header>Paso 1 · Principios generales (Step-Back)</p-accordion-header>
                <p-accordion-content><div class="md" [innerHTML]="m.meta.stepBackAnswer | markdown"></div></p-accordion-content>
              </p-accordion-panel>
            </p-accordion>
          }

          @if (renderAs() === 'MARKDOWN') {
            <div class="md" [innerHTML]="m.content | markdown"></div>
          } @else if (renderAs() === 'PLAIN') {
            <div class="plain">{{ m.content }}</div>
          } @else {
            <pre class="raw">{{ m.content }}</pre>
          }

          @if (m.meta.candidates?.length) {
            <p-accordion styleClass="extra">
              <p-accordion-panel value="sc">
                <p-accordion-header>
                  Self-Consistency · elegida la muestra {{ (m.meta.chosenIndex ?? 0) + 1 }} de {{ m.meta.candidates!.length }}
                  (acuerdo {{ (m.meta.agreement ?? 0) * 100 | number: '1.0-0' }}%)
                </p-accordion-header>
                <p-accordion-content>
                  @for (cand of m.meta.candidates; track $index) {
                    <div class="candidate" [class.chosen]="$index === m.meta.chosenIndex">
                      <strong>Muestra {{ $index + 1 }}</strong>
                      <pre class="raw">{{ cand }}</pre>
                    </div>
                  }
                </p-accordion-content>
              </p-accordion-panel>
            </p-accordion>
          }
        }

        <div class="meta">
          <span class="v">v{{ m.configVersion }}</span>
          @if (m.meta.reasoningMode) {
            <p-tag [value]="modeLabel()" severity="secondary" />
          }
          @if (m.meta.model) {
            <span>{{ m.meta.model }}</span>
          }
          @if (m.meta.usage?.totalTokens) {
            <span pTooltip="Prompt / respuesta / thinking">
              {{ m.meta.usage?.totalTokens }} tokens ({{ m.meta.usage?.promptTokens ?? 0 }}/{{ m.meta.usage?.outputTokens ?? 0 }}/{{ m.meta.usage?.thoughtsTokens ?? 0 }})
            </span>
          }
          @if (m.meta.latencyMs) {
            <span>{{ m.meta.latencyMs / 1000 | number: '1.1-1' }} s</span>
          }
          @if (m.meta.finishReason && m.meta.finishReason !== 'STOP') {
            <p-tag [value]="m.meta.finishReason" severity="warn" pTooltip="La respuesta no terminó normalmente (ej. MAX_TOKENS)" />
          }
          @if (m.meta.jsonValid === false) {
            <p-tag value="JSON inválido" severity="danger" />
          } @else if (m.meta.jsonRepaired) {
            <p-tag value="JSON reparado" severity="info" />
          }
          @if (!m.meta.error) {
            <p-button icon="pi pi-copy" [text]="true" size="small" severity="secondary" (onClick)="copy()" pTooltip="Copiar" ariaLabel="Copiar" />
          }
        </div>
      }
    </div>
  `,
  styles: `
    .msg { display: flex; flex-direction: column; margin-bottom: 1.25rem; }
    .msg.user { align-items: flex-end; }
    .bubble { background: var(--p-highlight-background); color: var(--p-highlight-color); padding: .65rem 1rem;
      border-radius: 18px 18px 4px 18px; max-width: min(80%, 680px); white-space: pre-wrap; overflow-wrap: anywhere; }
    .plain { white-space: pre-wrap; overflow-wrap: anywhere; line-height: 1.55; }
    .raw { white-space: pre-wrap; overflow-wrap: anywhere; font-family: ui-monospace, Consolas, monospace; font-size: .85rem;
      background: var(--p-content-hover-background); padding: .75rem; border-radius: 8px; margin: 0; }
    .error { color: var(--p-red-500); background: color-mix(in srgb, var(--p-red-500) 10%, transparent); padding: .75rem 1rem; border-radius: 8px; }
    .meta { display: flex; flex-wrap: wrap; gap: .5rem; align-items: center; margin-top: .5rem; font-size: .75rem; color: var(--p-text-muted-color); }
    .meta .v { font-weight: 600; }
    :host ::ng-deep .extra { margin: .5rem 0; }
    .candidate { margin-bottom: .75rem; opacity: .75; }
    .candidate.chosen { opacity: 1; }
    .candidate.chosen strong::after { content: ' ✓ elegida'; color: var(--p-green-500); }
  `,
})
export class MessageBubbleComponent {
  readonly message = input.required<Message>();
  readonly format = input<OutputFormat>('MARKDOWN');
  private readonly toast = inject(MessageService);

  protected readonly modeLabel = computed(() => MODE_LABEL[this.message().meta.reasoningMode ?? ''] ?? '');
  /** Markdown se renderiza; texto plano tal cual; XML/JSON en bloque monoespaciado. */
  protected readonly renderAs = computed(() => {
    const f = this.format();
    return f === 'MARKDOWN' ? 'MARKDOWN' : f === 'PLAIN' ? 'PLAIN' : 'RAW';
  });

  async copy(): Promise<void> {
    await navigator.clipboard.writeText(this.message().content);
    this.toast.add({ severity: 'success', summary: 'Copiado', life: 1500 });
  }
}
