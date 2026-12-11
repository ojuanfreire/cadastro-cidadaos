import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { Citizen } from '../../../src/models/Citizen.js';

const VALID_CPF = '529.982.247-25';

function assertInvalidName(name: string, message: string): void {
  assert.throws(() => Citizen.create({ name, cpf: VALID_CPF }), {
    name: 'ValidationError',
    field: 'name',
    message,
  });
}

describe('Citizen', () => {
  describe('create', () => {
    it('cria um cidadão com nome e CPF válidos', () => {
      const citizen = Citizen.create({ name: 'Maria da Silva', cpf: VALID_CPF });

      assert.equal(citizen.name, 'Maria da Silva');
      assert.equal(citizen.cpf.value, '52998224725');
    });

    it('remove espaços extras do nome', () => {
      const citizen = Citizen.create({ name: '  Maria   da  Silva ', cpf: VALID_CPF });

      assert.equal(citizen.name, 'Maria da Silva');
    });

    it('aceita nomes com acentos, hífen e apóstrofo', () => {
      const name = "Ana-Maria D'Ávila Conceição";

      assert.equal(Citizen.create({ name, cpf: VALID_CPF }).name, name);
    });

    it('unifica letras e acentos digitados separadamente (Unicode NFC)', () => {
      const citizen = Citizen.create({ name: 'José Silva', cpf: VALID_CPF });

      assert.equal(citizen.name, 'José Silva');
    });

    it('rejeita um nome vazio', () => {
      assertInvalidName('', 'O nome completo é obrigatório.');
      assertInvalidName('   ', 'O nome completo é obrigatório.');
    });

    it('rejeita um nome sem sobrenome', () => {
      assertInvalidName('Maria', 'Informe o nome completo (nome e sobrenome).');
    });

    it('rejeita um nome com números ou símbolos', () => {
      const message = 'O nome deve conter apenas letras, espaços, hífens e apóstrofos.';

      assertInvalidName('Maria Silva 2', message);
      assertInvalidName('Maria @Silva', message);
      assertInvalidName('Maria - Silva', message);
    });

    it('rejeita um nome com mais de 120 caracteres', () => {
      const name = `${'A'.repeat(60)} ${'B'.repeat(60)}`;

      assertInvalidName(name, 'O nome deve ter no máximo 120 caracteres.');
    });

    it('rejeita um CPF inválido', () => {
      assert.throws(() => Citizen.create({ name: 'Maria da Silva', cpf: '111.111.111-11' }), {
        name: 'ValidationError',
        field: 'cpf',
      });
    });
  });
});
