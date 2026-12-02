import { Injectable, inject, signal } from '@angular/core';
import { ChatRepository, MessageRepository } from '../data/repositories';
import { Chat, ChatSummary } from '../models/chat.model';
import { Message } from '../models/message.model';
import { PromptRunnerService } from '../gemini/prompt-runner.service';
import { CredentialsService } from './credentials.service';

export class MissingApiKeyError extends Error {
  constructor() {
    super('No hay API key cargada');
  }
}

/**
 * Casos de uso de charlas. Habla con los repositorios abstractos (no sabe si
 * abajo hay SQLite o una API) y mantiene la lista del sidebar en un signal.
 */
@Injectable({ providedIn: 'root' })
export class ChatStore {
  private readonly chats = inject(ChatRepository);
  private readonly messages = inject(MessageRepository);
  private readonly runner = inject(PromptRunnerService);
  private readonly credentials = inject(CredentialsService);

  readonly summaries = signal<ChatSummary[]>([]);

  async refresh(): Promise<void> {
    this.summaries.set(await this.chats.list());
  }

  getChat(id: string): Promise<Chat | null> {
    return this.chats.get(id);
  }

  getMessages(chatId: string): Promise<Message[]> {
    return this.messages.listByChat(chatId);
  }

  async saveChat(chat: Chat): Promise<void> {
    chat.updatedAt = new Date().toISOString();
    await this.chats.save(structuredClone(chat));
    await this.refresh();
  }

  async deleteChat(id: string): Promise<void> {
    await this.chats.delete(id);
    await this.refresh();
  }

  async duplicateChat(chat: Chat): Promise<Chat> {
    const now = new Date().toISOString();
    const copy: Chat = {
      ...structuredClone(chat),
      id: crypto.randomUUID(),
      name: `${chat.name} (copia)`.slice(0, 64),
      version: chat.version + 1,
      evaluation: null,
      evaluationNotes: '',
      createdAt: now,
      updatedAt: now,
    };
    await this.saveChat(copy);
    return copy;
  }

  /**
   * Envía un prompt: guarda el mensaje del usuario, consulta a Gemini según el
   * modo de razonamiento y guarda la respuesta (o el error) como mensaje del modelo.
   * Devuelve los dos mensajes nuevos.
   */
  async send(chat: Chat, history: Message[], prompt: string, signal?: AbortSignal): Promise<Message[]> {
    const apiKey = this.credentials.apiKey();
    if (!apiKey) throw new MissingApiKeyError();

    if (!history.length) {
      await this.saveChat(chat); // la charla se persiste recién con el primer prompt
    }
    const userMsg: Message = {
      id: crypto.randomUUID(),
      chatId: chat.id,
      role: 'user',
      content: prompt,
      configVersion: chat.version,
      meta: {},
      createdAt: new Date().toISOString(),
    };
    await this.messages.add(userMsg);

    let modelMsg: Message;
    try {
      const result = await this.runner.run(apiKey, chat.config, history, prompt, signal);
      modelMsg = this.modelMessage(chat, result.content, result.meta);
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      modelMsg = this.modelMessage(chat, '', { error: redactKey(msg, apiKey) });
    }
    await this.messages.add(modelMsg);
    await this.saveChat(chat); // actualiza updated_at para ordenar el sidebar
    return [userMsg, modelMsg];
  }

  private modelMessage(chat: Chat, content: string, meta: Message['meta']): Message {
    return {
      id: crypto.randomUUID(),
      chatId: chat.id,
      role: 'model',
      content,
      configVersion: chat.version,
      meta,
      createdAt: new Date(Date.now() + 1).toISOString(),
    };
  }
}

/** Por si un mensaje de error incluyera la key, se oculta antes de guardarlo. */
function redactKey(text: string, key: string): string {
  return key ? text.split(key).join('[API_KEY]') : text;
}
