import { Component, effect, inject, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ConfirmationService, MessageService } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { MessageModule } from 'primeng/message';
import { PasswordModule } from 'primeng/password';
import { maskApiKey } from '../../core/models/credential.model';
import { CredentialsService } from '../../core/state/credentials.service';
import { UiService } from '../../core/state/ui.service';
import { InfoHintComponent } from '../shared/info-hint.component';

type TestState = { kind: 'idle' } | { kind: 'testing' } | { kind: 'ok'; models: number } | { kind: 'error'; message: string };

@Component({
  selector: 'app-credentials-dialog',
  imports: [DialogModule, PasswordModule, ButtonModule, MessageModule, FormsModule, InfoHintComponent],
  template: `
    <p-dialog
      header="Configuración global · API Keys"
      [modal]="true"
      [visible]="ui.credentialsOpen()"
      (visibleChange)="ui.credentialsOpen.set($event)"
      [style]="{ width: '34rem' }"
      [breakpoints]="{ '640px': '95vw' }"
    >
      @if (ui.credentialsReason(); as reason) {
        <p-message severity="warn" styleClass="mb-3">{{ reason }}</p-message>
      }

      <div class="field">
        <span class="label-row"><label for="provider">Proveedor</label><app-info-hint key="provider" /></span>
        <span>Google Gemini (Google AI Studio)</span>
        <small>
          Conseguí tu key gratis en
          <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">aistudio.google.com/apikey</a>.
          Se guarda solo en este dispositivo (SQLite local) y nunca se incluye en exportaciones.
        </small>
      </div>

      <div class="field">
        <span class="label-row"><label for="apikey">API Key</label><app-info-hint key="apiKey" /></span>
        <p-password
          inputId="apikey"
          [ngModel]="draft()"
          (ngModelChange)="draft.set($event ?? '')"
          [toggleMask]="true"
          [feedback]="false"
          [placeholder]="current() ? 'Guardada: ' + current() : 'Pegá tu API key'"
          styleClass="w-full"
          [inputStyle]="{ width: '100%' }"
          autocomplete="off"
        />
      </div>

      @switch (test().kind) {
        @case ('ok') {
          <p-message severity="success">Conexión correcta: {{ okModels() }} modelos disponibles.</p-message>
        }
        @case ('error') {
          <p-message severity="error">{{ errorMessage() }}</p-message>
        }
      }

      <ng-template #footer>
        @if (current()) {
          <p-button label="Eliminar" icon="pi pi-trash" severity="danger" [text]="true" (onClick)="remove()" />
        }
        <span style="flex: 1"></span>
        <p-button
          label="Probar conexión"
          icon="pi pi-bolt"
          severity="secondary"
          [outlined]="true"
          [loading]="test().kind === 'testing'"
          [disabled]="!draft().trim() && !current()"
          (onClick)="runTest()"
        />
        <p-button label="Guardar" icon="pi pi-check" [disabled]="!draft().trim()" (onClick)="save()" />
      </ng-template>
    </p-dialog>
  `,
  styles: `
    :host ::ng-deep .mb-3 { margin-bottom: 1rem; }
    :host ::ng-deep .p-dialog-footer { display: flex; gap: .5rem; }
  `,
})
export class CredentialsDialogComponent {
  protected readonly ui = inject(UiService);
  private readonly credentials = inject(CredentialsService);
  private readonly toast = inject(MessageService);
  private readonly confirm = inject(ConfirmationService);

  protected readonly draft = signal('');
  protected readonly current = signal('');
  protected readonly test = signal<TestState>({ kind: 'idle' });

  constructor() {
    // Al abrir: formulario limpio. Al cerrar: se descarta el motivo del aviso.
    effect(() => {
      if (this.ui.credentialsOpen()) untracked(() => this.reset());
      else this.ui.credentialsReason.set(null);
    });
  }

  protected okModels(): number {
    const t = this.test();
    return t.kind === 'ok' ? t.models : 0;
  }
  protected errorMessage(): string {
    const t = this.test();
    return t.kind === 'error' ? t.message : '';
  }

  private reset(): void {
    this.draft.set('');
    this.test.set({ kind: 'idle' });
    this.current.set(maskApiKey(this.credentials.apiKey()));
  }

  async runTest(): Promise<void> {
    this.test.set({ kind: 'testing' });
    try {
      const models = await this.credentials.test(this.draft().trim() || this.credentials.apiKey());
      this.test.set({ kind: 'ok', models: models.length });
    } catch (e) {
      this.test.set({ kind: 'error', message: `No se pudo validar la key: ${e instanceof Error ? e.message : e}` });
    }
  }

  async save(): Promise<void> {
    await this.credentials.save(this.draft());
    this.toast.add({ severity: 'success', summary: 'API key guardada' });
    this.ui.credentialsOpen.set(false);
  }

  remove(): void {
    this.confirm.confirm({
      header: 'Eliminar API key',
      message: '¿Eliminar la API key guardada en este dispositivo?',
      acceptButtonProps: { label: 'Eliminar', severity: 'danger' },
      rejectButtonProps: { label: 'Cancelar', severity: 'secondary', outlined: true },
      accept: async () => {
        await this.credentials.remove();
        this.current.set('');
        this.toast.add({ severity: 'info', summary: 'API key eliminada' });
      },
    });
  }
}
