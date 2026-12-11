import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, it } from 'node:test';

import { Database } from '../../../src/database/Database.js';
import { Citizen } from '../../../src/models/Citizen.js';
import { SqliteCitizenRepository } from '../../../src/repositories/SqliteCitizenRepository.js';

describe('Database', () => {
  it('cria a pasta do arquivo e mantém os dados entre aberturas', () => {
    const directory = mkdtempSync(join(tmpdir(), 'cidadaos-'));
    const path = join(directory, 'nested', 'citizens.db');
    const citizen = Citizen.create({ name: 'Maria da Silva', cpf: '529.982.247-25' });

    try {
      const first = Database.open(path);
      new SqliteCitizenRepository(first.connection).save(citizen);
      first.close();

      const second = Database.open(path);
      const found = new SqliteCitizenRepository(second.connection).findByCpf(citizen.cpf);
      second.close();

      assert.ok(found);
      assert.equal(found.name, 'Maria da Silva');
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  });
});
