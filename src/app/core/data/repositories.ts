import { Chat, ChatSummary } from '../models/chat.model';
import { Credential, ProviderId } from '../models/credential.model';
import { Message } from '../models/message.model';

/**
 * Contratos de acceso a datos (patrón Repository).
 *
 * La UI y los servicios SOLO dependen de estas clases abstractas, que también
 * funcionan como tokens de inyección de Angular. La implementación concreta
 * (SQLite local hoy, API HTTP remota mañana) se elige en `provideDataAccess()`.
 *
 * Reglas para cualquier implementación:
 *  - Todos los métodos son asíncronos (Promise), aunque el backend sea local.
 *  - Reciben y devuelven modelos de dominio, nunca filas ni DTOs.
 *  - Los ids los genera el cliente (UUID v4), para que funcione igual offline y online.
 */
export abstract class ChatRepository {
  abstract list(): Promise<ChatSummary[]>;
  abstract get(id: string): Promise<Chat | null>;
  /** Inserta o actualiza (upsert) la charla completa. */
  abstract save(chat: Chat): Promise<void>;
  /** Borra la charla y todos sus mensajes. */
  abstract delete(id: string): Promise<void>;
}

export abstract class MessageRepository {
  abstract listByChat(chatId: string): Promise<Message[]>;
  abstract add(message: Message): Promise<void>;
  abstract deleteByChat(chatId: string): Promise<void>;
}

export abstract class CredentialRepository {
  abstract get(provider: ProviderId): Promise<Credential | null>;
  abstract save(credential: Credential): Promise<void>;
  abstract delete(provider: ProviderId): Promise<void>;
}

/**
 * Inicialización del backend de datos (abrir la base, correr migraciones,
 * comprobar conectividad, etc.). Se ejecuta una vez al arrancar la app.
 */
export abstract class DataStore {
  abstract init(): Promise<void>;
}
