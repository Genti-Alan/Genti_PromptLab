import { Injectable } from '@angular/core';
import { Capacitor } from '@capacitor/core';
import { CapacitorSQLite, SQLiteConnection, SQLiteDBConnection } from '@capacitor-community/sqlite';
import { DataStore } from '../repositories';
import { MIGRATIONS } from './migrations';

const DB_NAME = 'prompt_lab';

/**
 * Conexión única a SQLite, igual en Android (SQLite nativo) y en web
 * (jeep-sqlite = sql.js/WASM persistido en IndexedDB).
 *
 * Es el único lugar que sabe de Capacitor/SQLite. Los repositorios SQLite
 * piden `db()` y ejecutan SQL; el resto de la app no sabe que existe.
 */
@Injectable({ providedIn: 'root' })
export class SqliteDatabase extends DataStore {
  private readonly sqlite = new SQLiteConnection(CapacitorSQLite);
  private conn: SQLiteDBConnection | null = null;
  private initPromise: Promise<void> | null = null;
  readonly isWeb = Capacitor.getPlatform() === 'web';

  init(): Promise<void> {
    this.initPromise ??= this.doInit();
    return this.initPromise;
  }

  private async doInit(): Promise<void> {
    if (this.isWeb) {
      await this.setupWebStore();
    }
    const consistent = (await this.sqlite.checkConnectionsConsistency()).result;
    const exists = (await this.sqlite.isConnection(DB_NAME, false)).result;
    this.conn =
      consistent && exists
        ? await this.sqlite.retrieveConnection(DB_NAME, false)
        : await this.sqlite.createConnection(DB_NAME, false, 'no-encryption', 1, false);
    await this.conn.open();
    await this.conn.execute('PRAGMA foreign_keys = ON;', false);
    await this.migrate();
  }

  /**
   * jeep-sqlite es un Web Component que debe existir en el DOM antes de usar el plugin en web.
   *
   * Se usa el build "custom elements" (`dist/components`) y NO el lazy loader
   * (`jeep-sqlite/loader`): con el loader, el dev server (Vite) puede empaquetar el
   * runtime de Stencil dos veces y aparece "Couldn't find host element for jeep-sqlite
   * as it is unknown to this Stencil runtime" → "StoreName: undefined is not opened".
   */
  private async setupWebStore(): Promise<void> {
    const { defineCustomElement } = await import('jeep-sqlite/dist/components/jeep-sqlite');
    if (!customElements.get('jeep-sqlite')) {
      defineCustomElement();
    }
    if (!document.querySelector('jeep-sqlite')) {
      const el = document.createElement('jeep-sqlite');
      el.setAttribute('autoSave', 'true');
      el.setAttribute('wasmPath', 'assets');
      document.body.appendChild(el);
    }
    await customElements.whenDefined('jeep-sqlite');
    await this.sqlite.initWebStore();
  }

  /** Migraciones versionadas con PRAGMA user_version. Solo se agregan, nunca se editan. */
  private async migrate(): Promise<void> {
    const db = this.db();
    const res = await db.query('PRAGMA user_version;');
    const current = Number(res.values?.[0]?.user_version ?? 0);
    for (let v = current; v < MIGRATIONS.length; v++) {
      await db.execute(MIGRATIONS[v], true);
      await db.execute(`PRAGMA user_version = ${v + 1};`, false);
    }
    await this.persist();
  }

  db(): SQLiteDBConnection {
    if (!this.conn) throw new Error('La base de datos no está inicializada');
    return this.conn;
  }

  async query<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T[]> {
    await this.init();
    const res = await this.db().query(sql, params);
    return (res.values ?? []) as T[];
  }

  async run(sql: string, params: unknown[] = []): Promise<void> {
    await this.init();
    await this.db().run(sql, params, true);
    await this.persist();
  }

  /** En web fuerza el guardado del archivo en IndexedDB (en nativo no hace falta). */
  private async persist(): Promise<void> {
    if (this.isWeb) {
      await this.sqlite.saveToStore(DB_NAME);
    }
  }
}
