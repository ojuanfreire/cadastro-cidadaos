import type { DatabaseSync, SQLOutputValue } from 'node:sqlite';

import { Citizen } from '../models/Citizen.js';
import type { Cpf } from '../models/Cpf.js';
import type { CitizenRepository } from './CitizenRepository.js';

interface CitizenRow {
  cpf: string;
  name: string;
}

export class SqliteCitizenRepository implements CitizenRepository {
  private static readonly SEARCH_LIMIT = 50;

  public constructor(private readonly connection: DatabaseSync) {}

  public save(citizen: Citizen): void {
    this.connection
      .prepare('INSERT INTO citizens (cpf, name, normalized_name) VALUES (?, ?, ?)')
      .run(citizen.cpf.value, citizen.name, SqliteCitizenRepository.normalize(citizen.name));
  }

  public findByCpf(cpf: Cpf): Citizen | undefined {
    const row = this.connection
      .prepare('SELECT cpf, name FROM citizens WHERE cpf = ?')
      .get(cpf.value);

    return row ? SqliteCitizenRepository.toCitizen(row) : undefined;
  }

  public searchByCpfPrefix(digits: string): Citizen[] {
    const rows = this.connection
      .prepare(
        `SELECT cpf, name FROM citizens
         WHERE cpf LIKE ?
         ORDER BY normalized_name
         LIMIT ?`,
      )
      .all(`${digits}%`, SqliteCitizenRepository.SEARCH_LIMIT);

    return rows.map((row) => SqliteCitizenRepository.toCitizen(row));
  }

  public searchByName(term: string): Citizen[] {
    const normalizedTerm = SqliteCitizenRepository.normalize(term);
    const rows = this.connection
      .prepare(
        `SELECT cpf, name FROM citizens
         WHERE normalized_name LIKE ? ESCAPE '\\'
         ORDER BY normalized_name
         LIMIT ?`,
      )
      .all(
        `%${SqliteCitizenRepository.escapeLike(normalizedTerm)}%`,
        SqliteCitizenRepository.SEARCH_LIMIT,
      );

    return rows.map((row) => SqliteCitizenRepository.toCitizen(row));
  }

  /*
   Minúsculas e sem acentos. O NFD separa letra e acento ("é" vira "e" + "´"), e \p{M} remove
   o acento.
  */
  private static normalize(text: string): string {
    return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  }

  // Escapa \, % e _ para que o termo seja tratado como texto, e não como curinga do LIKE.
  private static escapeLike(text: string): string {
    return text.replace(/[\\%_]/g, '\\$&');
  }

  private static toCitizen(row: Record<string, SQLOutputValue>): Citizen {
    // O schema garante que cpf e name são TEXT NOT NULL.
    const { cpf, name } = row as unknown as CitizenRow;

    return Citizen.create({ name, cpf });
  }
}
