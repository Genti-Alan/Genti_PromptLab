import { Component, ElementRef, computed, effect, inject, input, signal, untracked, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ConfirmationService, MenuItem, MessageService } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { DrawerModule } from 'primeng/drawer';
import { MenuModule } from 'primeng/menu';
import { ProgressSpinnerModule } from 'primeng/progressspinner';
import { TagModule } from 'primeng/tag';
import { TextareaModule } from 'primeng/textarea';
import { TooltipModule } from 'primeng/tooltip';
import { downloadText, exportChatJson, exportChatMarkdown, slugify } from '../../core/export/chat-export';
import { Chat, Evaluation, newChatDraft } from '../../core/models/chat.model';
import { Message } from '../../core/models/message.model';
import { ChatStore, MissingApiKeyError } from '../../core/state/chat-store.service';
import { UiService } from '../../core/state/ui.service';
import { hasBlockingIssues, validateConfig } from '../../core/validation/compat-rules';
import { ChatConfigFormComponent } from './chat-config-form.component';
import { MessageBubbleComponent } from './message-bubble.component';
import { TokenEstimateComponent } from './token-estimate.component';

const EVAL_TAG: Record<Evaluation, { label: string; severity: 'success' | 'warn' | 'danger' }> = {
  OK: { label: 'OK', severity: 'success' },
  SOMETIMES_OK: { label: 'A veces OK', severity: 'warn' },
  NOT_OK: { label: 'No OK', severity: 'danger' },
};

@Component({
  selector: 'app-chat-page',
  imports: [
    FormsModule,
    ButtonModule,
    DrawerModule,
    MenuModule,
    TagModule,
    TextareaModule,
    TooltipModule,
    ProgressSpinnerModule,
    ChatConfigFormComponent,
    MessageBubbleComponent,
    TokenEstimateComponent,
  ],
  templateUrl: './chat-page.component.html',
  styleUrl: './chat-page.component.scss',
})
export class ChatPageComponent {
  /** Parámetro de ruta (`new` o el id de una charla). */
  readonly id = input<string>('new');
  /** Query param que fuerza un formulario nuevo al tocar "+ Nueva Charla" estando en /chat/new. */
  readonly t = input<string | undefined>();

  private readonly store = inject(ChatStore);
  private readonly ui = inject(UiService);
  private readonly router = inject(Router);
  private readonly toast = inject(MessageService);
  private readonly confirm = inject(ConfirmationService);

  protected readonly chat = signal<Chat | null>(null);
  protected readonly messages = signal<Message[]>([]);
  protected readonly loading = signal(true);
  protected readonly sending = signal(false);
  protected readonly pendingPrompt = signal<string | null>(null);
  protected readonly configOpen = signal(false);
  /** Copia editable de la charla mientras el drawer de Configuración está abierto. */
  protected readonly editChat = signal<Chat | null>(null);
  protected readonly prompt = signal('');

  protected readonly isNew = computed(() => this.messages().length === 0 && !this.pendingPrompt());
  protected readonly menuItems: MenuItem[] = [
    { label: 'Nueva iteración (duplicar)', icon: 'pi pi-copy', command: () => this.duplicate() },
    { label: 'Exportar Markdown', icon: 'pi pi-file', command: () => this.export('md') },
    { label: 'Exportar JSON', icon: 'pi pi-code', command: () => this.export('json') },
    { separator: true },
    { label: 'Eliminar charla', icon: 'pi pi-trash', command: () => this.remove() },
  ];

  private readonly scroller = viewChild<ElementRef<HTMLElement>>('scroller');
  private abort: AbortController | null = null;
  /** Evita recargar desde la base cuando la navegación la provocamos nosotros (primer envío). */
  private skipReloadFor: string | null = null;

  constructor() {
    effect(() => {
      const id = this.id();
      this.t();
      untracked(() => this.load(id));
    });
  }

  private async load(id: string): Promise<void> {
    if (id === this.skipReloadFor) {
      this.skipReloadFor = null;
      return;
    }
    this.abort?.abort();
    this.configOpen.set(false);
    this.prompt.set('');
    this.pendingPrompt.set(null);
    if (id === 'new') {
      this.chat.set(newChatDraft());
      this.messages.set([]);
      this.loading.set(false);
      return;
    }
    this.loading.set(true);
    const chat = await this.store.getChat(id);
    if (!chat) {
      this.toast.add({ severity: 'warn', summary: 'La charla no existe' });
      this.router.navigate(['/chat', 'new'], { replaceUrl: true });
      return;
    }
    this.chat.set(chat);
    this.messages.set(await this.store.getMessages(id));
    this.loading.set(false);
    this.scrollToBottom();
  }

  protected evalTag(e: Evaluation | null) {
    return e ? EVAL_TAG[e] : null;
  }

  protected onKeydown(ev: KeyboardEvent): void {
    if (ev.key === 'Enter' && !ev.shiftKey && !ev.isComposing) {
      ev.preventDefault();
      this.send();
    }
  }

  async send(): Promise<void> {
    const chat = this.chat();
    const text = this.prompt().trim();
    if (!chat || !text || this.sending()) return;

    if (hasBlockingIssues(validateConfig(chat.config))) {
      this.toast.add({
        severity: 'error',
        summary: 'Configuración incompatible',
        detail: 'Corregí los errores marcados en la configuración antes de enviar.',
      });
      if (!this.isNew()) this.openConfig();
      return;
    }

    const wasNew = this.messages().length === 0;
    this.sending.set(true);
    this.pendingPrompt.set(text);
    this.prompt.set('');
    this.scrollToBottom();
    this.abort = new AbortController();
    try {
      const added = await this.store.send(chat, this.messages(), text, this.abort.signal);
      this.messages.update((list) => [...list, ...added]);
      if (wasNew) {
        this.skipReloadFor = chat.id;
        this.router.navigate(['/chat', chat.id], { replaceUrl: true });
      }
    } catch (e) {
      this.prompt.set(text);
      if (e instanceof MissingApiKeyError) {
        this.ui.openCredentials('Cargá tu API key de Gemini para poder enviar consultas.');
      } else {
        this.toast.add({ severity: 'error', summary: 'Error', detail: e instanceof Error ? e.message : String(e) });
      }
    } finally {
      this.sending.set(false);
      this.pendingPrompt.set(null);
      this.abort = null;
      this.scrollToBottom();
    }
  }

  stop(): void {
    this.abort?.abort();
  }

  /** Guardar la charla nueva sin enviar todavía un prompt. */
  async saveDraft(): Promise<void> {
    const chat = this.chat();
    if (!chat) return;
    await this.store.saveChat(chat);
    this.toast.add({ severity: 'success', summary: 'Charla guardada' });
    if (this.id() === 'new') {
      this.skipReloadFor = chat.id;
      this.router.navigate(['/chat', chat.id], { replaceUrl: true });
    }
  }

  openConfig(): void {
    const chat = this.chat();
    if (!chat) return;
    this.editChat.set(structuredClone(chat));
    this.configOpen.set(true);
  }

  async saveConfig(): Promise<void> {
    const original = this.chat();
    const edited = this.editChat();
    if (!original || !edited) return;
    const configChanged = JSON.stringify(original.config) !== JSON.stringify(edited.config);
    // Cambiar parámetros del prompt en una charla ya iniciada = nueva iteración.
    if (configChanged && edited.version === original.version) {
      edited.version = original.version + 1;
    }
    await this.store.saveChat(edited);
    this.chat.set(edited);
    this.configOpen.set(false);
    this.toast.add({
      severity: 'success',
      summary: 'Configuración guardada',
      detail: configChanged ? `Ahora en la versión ${edited.version}.` : undefined,
    });
  }

  private async duplicate(): Promise<void> {
    const chat = this.chat();
    if (!chat) return;
    const copy = await this.store.duplicateChat(chat);
    this.toast.add({ severity: 'success', summary: 'Nueva iteración creada', detail: copy.name });
    this.router.navigate(['/chat', copy.id]);
  }

  private export(kind: 'md' | 'json'): void {
    const chat = this.chat();
    if (!chat) return;
    const base = `${slugify(chat.name)}-v${chat.version}`;
    if (kind === 'md') downloadText(`${base}.md`, exportChatMarkdown(chat, this.messages()), 'text/markdown');
    else downloadText(`${base}.json`, exportChatJson(chat, this.messages()), 'application/json');
  }

  private remove(): void {
    const chat = this.chat();
    if (!chat) return;
    this.confirm.confirm({
      header: 'Eliminar charla',
      message: `¿Eliminar "${chat.name}" y todo su historial? No se puede deshacer.`,
      acceptButtonProps: { label: 'Eliminar', severity: 'danger' },
      rejectButtonProps: { label: 'Cancelar', severity: 'secondary', outlined: true },
      accept: async () => {
        await this.store.deleteChat(chat.id);
        this.router.navigate(['/chat', 'new'], { replaceUrl: true });
      },
    });
  }

  private scrollToBottom(): void {
    setTimeout(() => {
      const el = this.scroller()?.nativeElement;
      if (el) el.scrollTop = el.scrollHeight;
    });
  }
}
