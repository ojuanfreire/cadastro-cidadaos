import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';

import type { Citizen } from '../../../src/models/Citizen.js';
import { Cpf } from '../../../src/models/Cpf.js';
import { CitizenService } from '../../../src/services/CitizenService.js';
import { InMemoryCitizenRepository } from '../../doubles/InMemoryCitizenRepository.js';

function namesOf(citizens: Citizen[]): string[] {
  return citizens.map((citizen) => citizen.name);
}

describe('CitizenService', () => {
  let repository: InMemoryCitizenRepository;
  let service: CitizenService;

  beforeEach(() => {
    repository = new InMemoryCitizenRepository();
    service = new CitizenService(repository);
  });

  describe('register', () => {
    it('cadastra o cidadão e o retorna', () => {
      const citizen = service.register({ name: 'Maria da Silva', cpf: '529.982.247-25' });

      assert.equal(citizen.name, 'Maria da Silva');
      assert.equal(citizen.cpf.value, '52998224725');
      assert.equal(repository.findByCpf(citizen.cpf), citizen);
    });

    it('rejeita um CPF já cadastrado, mesmo informado em outro formato', () => {
      service.register({ name: 'Maria da Silva', cpf: '529.982.247-25' });

      assert.throws(() => service.register({ name: 'João Pereira', cpf: '52998224725' }), {
        name: 'ConflictError',
        field: 'cpf',
        message: 'Já existe um cidadão cadastrado com este CPF.',
      });
      assert.equal(repository.findByCpf(Cpf.create('52998224725'))?.name, 'Maria da Silva');
    });

    it('não salva nada quando os dados são inválidos', () => {
      assert.throws(() => service.register({ name: 'Maria', cpf: '529.982.247-25' }), {
        name: 'ValidationError',
        field: 'name',
      });
      assert.equal(repository.findByCpf(Cpf.create('52998224725')), undefined);
    });
  });

  describe('search', () => {
    beforeEach(() => {
      service.register({ name: 'Maria da Silva', cpf: '529.982.247-25' });
      service.register({ name: 'João Pereira', cpf: '111.444.777-35' });
    });

    it('busca por CPF quando o termo contém apenas dígitos e pontuação de CPF', () => {
      assert.deepEqual(namesOf(service.search('529.982.247-25')), ['Maria da Silva']);
      assert.deepEqual(namesOf(service.search('11144477735')), ['João Pereira']);
    });

    it('busca por parte do CPF', () => {
      assert.deepEqual(namesOf(service.search('529.98')), ['Maria da Silva']);
    });

    it('busca por nome quando o termo contém letras', () => {
      assert.deepEqual(namesOf(service.search('  joão ')), ['João Pereira']);
    });

    it('retorna uma lista vazia quando ninguém corresponde ao termo', () => {
      assert.deepEqual(service.search('Fernanda'), []);
      assert.deepEqual(service.search('999.999'), []);
    });

    it('não trata pontuação sem dígitos como busca por CPF', () => {
      assert.deepEqual(service.search('.-.'), []);
    });

    it('rejeita um termo vazio', () => {
      assert.throws(() => service.search('   '), {
        name: 'ValidationError',
        field: 'q',
        message: 'Informe um nome ou CPF para pesquisar.',
      });
    });
  });
});
