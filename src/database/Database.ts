import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

export class Database {
  private static readonly IN_MEMORY = ':memory:';

  private constructor(public readonly connection: DatabaseSync) {}

  public static open(path: string): Database {
    if (path !== Database.IN_MEMORY) {
      mkdirSync(dirname(path), { recursive: true });
    }

    const database = new Database(new DatabaseSync(path));
    database.createSchema();

    return database;
  }

  public close(): void {
    this.connection.close();
  }

  private createSchema(): void {
    this.connection.exec(`
      CREATE TABLE IF NOT EXISTS citizens (
        cpf             TEXT PRIMARY KEY,
        name            TEXT NOT NULL,
        normalized_name TEXT NOT NULL
      )
    `);
  }
}
