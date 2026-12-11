import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it } from 'node:test';

import { Database } from '../../../src/database/Database.js';
import { Citizen } from '../../../src/models/Citizen.js';
import { Cpf } from '../../../src/models/Cpf.js';
import { SqliteCitizenRepository } from '../../../src/repositories/SqliteCitizenRepository.js';

const joao = Citizen.create({ name: 'João Pereira', cpf: '529.982.247-25' });
const maria = Citizen.create({ name: 'Maria da Silva', cpf: '111.444.777-35' });
const ana = Citizen.create({ name: 'Ana Joana Souza', cpf: '100.000.001-08' });
const alvaro = Citizen.create({ name: 'Álvaro Santos', cpf: '100.000.028-10' });

function namesOf(citizens: Citizen[]): string[] {
  return citizens.map((citizen) => citizen.name);
}

describe('SqliteCitizenRepository', () => {
  let database: Database;
  let repository: SqliteCitizenRepository;

  beforeEach(() => {
    database = Database.open(':memory:');
    repository = new SqliteCitizenRepository(database.connection);
  });

  afterEach(() => {
    database.close();
  });

  describe('save e findByCpf', () => {
    it('salva um cidadão e o encontra pelo CPF', () => {
      repository.save(joao);

      const found = repository.findByCpf(Cpf.create('52998224725'));

      assert.ok(found);
      assert.equal(found.name, 'João Pereira');
      assert.equal(found.cpf.value, '52998224725');
    });

    it('retorna undefined quando o CPF não está cadastrado', () => {
      assert.equal(repository.findByCpf(joao.cpf), undefined);
    });

    it('impede, no próprio banco, dois cadastros com o mesmo CPF', () => {
      repository.save(joao);

      const duplicate = Citizen.create({ name: 'Outro Nome', cpf: joao.cpf.value });

      assert.throws(() => {
        repository.save(duplicate);
      }, /UNIQUE constraint failed/);
    });
  });

  describe('searchByCpfPrefix', () => {
    beforeEach(() => {
      [joao, maria, ana, alvaro].forEach((citizen) => {
        repository.save(citizen);
      });
    });

    it('encontra pelo CPF completo', () => {
      assert.deepEqual(namesOf(repository.searchByCpfPrefix('52998224725')), ['João Pereira']);
    });

    it('encontra todos os CPFs que começam com os dígitos informados', () => {
      assert.deepEqual(namesOf(repository.searchByCpfPrefix('1000000')), [
        'Álvaro Santos',
        'Ana Joana Souza',
      ]);
    });

    it('retorna uma lista vazia quando nenhum CPF corresponde', () => {
      assert.deepEqual(repository.searchByCpfPrefix('999'), []);
    });
  });

  describe('searchByName', () => {
    beforeEach(() => {
      [joao, maria, ana, alvaro].forEach((citizen) => {
        repository.save(citizen);
      });
    });

    it('ignora maiúsculas, minúsculas e acentos', () => {
      assert.deepEqual(namesOf(repository.searchByName('joao')), ['João Pereira']);
      assert.deepEqual(namesOf(repository.searchByName('JOÃO')), ['João Pereira']);
      assert.deepEqual(namesOf(repository.searchByName('alvaro')), ['Álvaro Santos']);
    });

    it('encontra por parte do nome', () => {
      assert.deepEqual(namesOf(repository.searchByName('joa')), [
        'Ana Joana Souza',
        'João Pereira',
      ]);
      assert.deepEqual(namesOf(repository.searchByName('silva')), ['Maria da Silva']);
    });

    it('ordena os resultados alfabeticamente, ignorando acentos', () => {
      assert.deepEqual(namesOf(repository.searchByName('a')), [
        'Álvaro Santos',
        'Ana Joana Souza',
        'João Pereira',
        'Maria da Silva',
      ]);
    });

    it('trata % e _ como texto, e não como curingas', () => {
      assert.deepEqual(repository.searchByName('%'), []);
      assert.deepEqual(repository.searchByName('_'), []);
    });

    it('retorna uma lista vazia quando nenhum nome corresponde', () => {
      assert.deepEqual(repository.searchByName('Fernanda'), []);
    });
  });
});
