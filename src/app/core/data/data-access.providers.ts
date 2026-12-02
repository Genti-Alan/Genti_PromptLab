import { provideHttpClient } from '@angular/common/http';
import { EnvironmentProviders, Provider, makeEnvironmentProviders } from '@angular/core';
import { ChatRepository, CredentialRepository, DataStore, MessageRepository } from './repositories';
import { SqliteDatabase } from './sqlite/sqlite-database.service';
import {
  SqliteChatRepository,
  SqliteCredentialRepository,
  SqliteMessageRepository,
} from './sqlite/sqlite.repositories';
import {
  API_BASE_URL,
  HttpChatRepository,
  HttpDataStore,
  HttpMessageRepository,
  HttpModeCredentialRepository,
} from './http/http.repositories';

export type DataAccessOptions =
  | { backend: 'sqlite' }
  | { backend: 'http'; apiBaseUrl: string };

/**
 * ÚNICO punto donde se decide de dónde salen los datos.
 * Cambiar de SQLite local a una API remota es cambiar el `backend` acá.
 */
export function provideDataAccess(options: DataAccessOptions): EnvironmentProviders {
  const providers: (Provider | EnvironmentProviders)[] = [];
  if (options.backend === 'sqlite') {
    providers.push(
      { provide: DataStore, useExisting: SqliteDatabase },
      { provide: ChatRepository, useClass: SqliteChatRepository },
      { provide: MessageRepository, useClass: SqliteMessageRepository },
      { provide: CredentialRepository, useClass: SqliteCredentialRepository },
    );
  } else {
    providers.push(
      provideHttpClient(),
      { provide: API_BASE_URL, useValue: options.apiBaseUrl },
      { provide: DataStore, useClass: HttpDataStore },
      { provide: ChatRepository, useClass: HttpChatRepository },
      { provide: MessageRepository, useClass: HttpMessageRepository },
      { provide: CredentialRepository, useClass: HttpModeCredentialRepository },
    );
  }
  return makeEnvironmentProviders(providers);
}
