/**
 * Esquema SQLite. Cada entrada es una migración; el índice + 1 es la versión
 * (PRAGMA user_version). Para cambiar el esquema, AGREGAR una nueva entrada.
 *
 * Decisión: los metadatos que se listan o filtran (nombre, modelo, evaluación…)
 * van en columnas; la configuración detallada del prompt va en `config_json`
 * para poder evolucionarla sin migraciones (ver normalizeChatConfig()).
 */
export const MIGRATIONS: string[] = [
  `
  CREATE TABLE IF NOT EXISTS chats (
    id               TEXT PRIMARY KEY NOT NULL,
    name             TEXT NOT NULL,
    goal             TEXT NOT NULL DEFAULT '',
    version          INTEGER NOT NULL DEFAULT 1,
    evaluation       TEXT,
    evaluation_notes TEXT NOT NULL DEFAULT '',
    model            TEXT NOT NULL,
    config_json      TEXT NOT NULL,
    created_at       TEXT NOT NULL,
    updated_at       TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS messages (
    id             TEXT PRIMARY KEY NOT NULL,
    chat_id        TEXT NOT NULL REFERENCES chats(id) ON DELETE CASCADE,
    role           TEXT NOT NULL,
    content        TEXT NOT NULL,
    config_version INTEGER NOT NULL DEFAULT 1,
    meta_json      TEXT NOT NULL DEFAULT '{}',
    created_at     TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_messages_chat ON messages(chat_id, created_at);
  CREATE TABLE IF NOT EXISTS credentials (
    provider   TEXT PRIMARY KEY NOT NULL,
    api_key    TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
  `,
];
