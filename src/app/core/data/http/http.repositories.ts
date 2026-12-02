import { HttpClient } from '@angular/common/http';
import { Injectable, InjectionToken, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { Chat, ChatSummary } from '../../models/chat.model';
import { Message } from '../../models/message.model';
import { ChatRepository, DataStore, MessageRepository } from '../repositories';

/**
 * Implementación REMOTA de los repositorios (preparada, no activa).
 *
 * Para usarla: `provideDataAccess({ backend: 'http', apiBaseUrl: 'https://mi-api' })`
 * en app.config.ts. El contrato REST esperado está documentado en CLAUDE.md
 * (sección "Contrato de la API remota"). Ningún componente necesita cambiar.
 */
export const API_BASE_URL = new InjectionToken<string>('API_BASE_URL');

@Injectable()
export class HttpDataStore extends DataStore {
  async init(): Promise<void> {
    // Lugar para un health-check o la autenticación contra el backend.
  }
}

@Injectable()
export class HttpChatRepository extends ChatRepository {
  private readonly http = inject(HttpClient);
  private readonly base = inject(API_BASE_URL);

  list(): Promise<ChatSummary[]> {
    return firstValueFrom(this.http.get<ChatSummary[]>(`${this.base}/chats`));
  }
  async get(id: string): Promise<Chat | null> {
    try {
      return await firstValueFrom(this.http.get<Chat>(`${this.base}/chats/${id}`));
    } catch {
      return null;
    }
  }
  async save(chat: Chat): Promise<void> {
    await firstValueFrom(this.http.put(`${this.base}/chats/${chat.id}`, chat));
  }
  async delete(id: string): Promise<void> {
    await firstValueFrom(this.http.delete(`${this.base}/chats/${id}`));
  }
}

@Injectable()
export class HttpMessageRepository extends MessageRepository {
  private readonly http = inject(HttpClient);
  private readonly base = inject(API_BASE_URL);

  listByChat(chatId: string): Promise<Message[]> {
    return firstValueFrom(this.http.get<Message[]>(`${this.base}/chats/${chatId}/messages`));
  }
  async add(m: Message): Promise<void> {
    await firstValueFrom(this.http.post(`${this.base}/chats/${m.chatId}/messages`, m));
  }
  async deleteByChat(chatId: string): Promise<void> {
    await firstValueFrom(this.http.delete(`${this.base}/chats/${chatId}/messages`));
  }
}

/**
 * Las API keys son secretos del usuario: aunque los datos vivan en un servidor,
 * por defecto se siguen guardando en el dispositivo (SQLite). Si en el futuro el
 * backend las gestiona, reemplazar por una implementación HTTP como las de arriba.
 */
export { SqliteCredentialRepository as HttpModeCredentialRepository } from '../sqlite/sqlite.repositories';
