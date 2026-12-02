import { Injectable, inject } from '@angular/core';
import { Chat, ChatSummary, Evaluation, normalizeChatConfig } from '../../models/chat.model';
import { Credential, ProviderId } from '../../models/credential.model';
import { Message, MessageRole } from '../../models/message.model';
import { ChatRepository, CredentialRepository, MessageRepository } from '../repositories';
import { SqliteDatabase } from './sqlite-database.service';

interface ChatRow {
  id: string;
  name: string;
  goal: string;
  version: number;
  evaluation: string | null;
  evaluation_notes: string;
  model: string;
  config_json: string;
  created_at: string;
  updated_at: string;
}

interface MessageRow {
  id: string;
  chat_id: string;
  role: string;
  content: string;
  config_version: number;
  meta_json: string;
  created_at: string;
}

function parseJson<T>(text: string | null | undefined, fallback: T): T {
  try {
    return text ? (JSON.parse(text) as T) : fallback;
  } catch {
    return fallback;
  }
}

@Injectable()
export class SqliteChatRepository extends ChatRepository {
  private readonly db = inject(SqliteDatabase);

  async list(): Promise<ChatSummary[]> {
    const rows = await this.db.query<Pick<ChatRow, 'id' | 'name' | 'model' | 'updated_at'>>(
      'SELECT id, name, model, updated_at FROM chats ORDER BY updated_at DESC',
    );
    return rows.map((r) => ({ id: r.id, name: r.name, model: r.model, updatedAt: r.updated_at }));
  }

  async get(id: string): Promise<Chat | null> {
    const [r] = await this.db.query<ChatRow>('SELECT * FROM chats WHERE id = ?', [id]);
    if (!r) return null;
    return {
      id: r.id,
      name: r.name,
      goal: r.goal,
      version: Number(r.version),
      evaluation: (r.evaluation as Evaluation | null) ?? null,
      evaluationNotes: r.evaluation_notes,
      config: normalizeChatConfig(parseJson(r.config_json, null)),
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    };
  }

  async save(chat: Chat): Promise<void> {
    await this.db.run(
      `INSERT INTO chats (id, name, goal, version, evaluation, evaluation_notes, model, config_json, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         name = excluded.name, goal = excluded.goal, version = excluded.version,
         evaluation = excluded.evaluation, evaluation_notes = excluded.evaluation_notes,
         model = excluded.model, config_json = excluded.config_json, updated_at = excluded.updated_at`,
      [
        chat.id,
        chat.name,
        chat.goal,
        chat.version,
        chat.evaluation,
        chat.evaluationNotes,
        chat.config.sampling.model,
        JSON.stringify(chat.config),
        chat.createdAt,
        chat.updatedAt,
      ],
    );
  }

  async delete(id: string): Promise<void> {
    await this.db.run('DELETE FROM messages WHERE chat_id = ?', [id]);
    await this.db.run('DELETE FROM chats WHERE id = ?', [id]);
  }
}

@Injectable()
export class SqliteMessageRepository extends MessageRepository {
  private readonly db = inject(SqliteDatabase);

  async listByChat(chatId: string): Promise<Message[]> {
    const rows = await this.db.query<MessageRow>(
      'SELECT * FROM messages WHERE chat_id = ? ORDER BY created_at ASC',
      [chatId],
    );
    return rows.map((r) => ({
      id: r.id,
      chatId: r.chat_id,
      role: r.role as MessageRole,
      content: r.content,
      configVersion: Number(r.config_version),
      meta: parseJson(r.meta_json, {}),
      createdAt: r.created_at,
    }));
  }

  async add(m: Message): Promise<void> {
    await this.db.run(
      `INSERT INTO messages (id, chat_id, role, content, config_version, meta_json, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [m.id, m.chatId, m.role, m.content, m.configVersion, JSON.stringify(m.meta ?? {}), m.createdAt],
    );
  }

  async deleteByChat(chatId: string): Promise<void> {
    await this.db.run('DELETE FROM messages WHERE chat_id = ?', [chatId]);
  }
}

@Injectable()
export class SqliteCredentialRepository extends CredentialRepository {
  private readonly db = inject(SqliteDatabase);

  async get(provider: ProviderId): Promise<Credential | null> {
    const [r] = await this.db.query<{ provider: string; api_key: string; updated_at: string }>(
      'SELECT * FROM credentials WHERE provider = ?',
      [provider],
    );
    return r ? { provider: r.provider as ProviderId, apiKey: r.api_key, updatedAt: r.updated_at } : null;
  }

  async save(c: Credential): Promise<void> {
    await this.db.run(
      `INSERT INTO credentials (provider, api_key, updated_at) VALUES (?, ?, ?)
       ON CONFLICT(provider) DO UPDATE SET api_key = excluded.api_key, updated_at = excluded.updated_at`,
      [c.provider, c.apiKey, c.updatedAt],
    );
  }

  async delete(provider: ProviderId): Promise<void> {
    await this.db.run('DELETE FROM credentials WHERE provider = ?', [provider]);
  }
}
