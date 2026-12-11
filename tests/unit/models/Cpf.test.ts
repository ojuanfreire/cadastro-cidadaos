import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { Cpf } from '../../../src/models/Cpf.js';

function assertInvalidCpf(input: string, message: string): void {
  assert.throws(() => Cpf.create(input), { name: 'ValidationError', field: 'cpf', message });
}

describe('Cpf', () => {
  describe('create', () => {
    it('aceita um CPF válido contendo apenas dígitos', () => {
      assert.equal(Cpf.create('52998224725').value, '52998224725');
    });

    it('aceita um CPF válido com máscara e armazena apenas os dígitos', () => {
      assert.equal(Cpf.create('529.982.247-25').value, '52998224725');
    });

    it('aceita um CPF com máscara parcial', () => {
      assert.equal(Cpf.create('529982247-25').value, '52998224725');
    });

    it('ignora espaços nas extremidades', () => {
      assert.equal(Cpf.create('  111.444.777-35  ').value, '11144477735');
    });

    it('aceita CPFs cujo dígito verificador calculado é 0 (resto 10)', () => {
      assert.equal(Cpf.create('100.000.001-08').value, '10000000108');
      assert.equal(Cpf.create('100.000.028-10').value, '10000002810');
    });

    it('rejeita um CPF vazio', () => {
      assertInvalidCpf('', 'O CPF é obrigatório.');
      assertInvalidCpf('   ', 'O CPF é obrigatório.');
    });

    it('rejeita um CPF com menos ou mais de 11 dígitos', () => {
      assertInvalidCpf('5299822472', 'O CPF deve conter 11 dígitos.');
      assertInvalidCpf('529982247250', 'O CPF deve conter 11 dígitos.');
    });

    it('rejeita um CPF com caracteres não numéricos', () => {
      assertInvalidCpf('529.982.247-2a', 'O CPF deve conter 11 dígitos.');
      assertInvalidCpf('529-982-247.25', 'O CPF deve conter 11 dígitos.');
    });

    it('rejeita um CPF com o primeiro dígito verificador incorreto', () => {
      assertInvalidCpf('529.982.247-35', 'CPF inválido.');
    });

    it('rejeita um CPF com o segundo dígito verificador incorreto', () => {
      assertInvalidCpf('529.982.247-26', 'CPF inválido.');
    });

    it('rejeita CPFs com todos os dígitos iguais', () => {
      assertInvalidCpf('000.000.000-00', 'CPF inválido.');
      assertInvalidCpf('111.111.111-11', 'CPF inválido.');
      assertInvalidCpf('99999999999', 'CPF inválido.');
    });
  });

  describe('formatted', () => {
    it('retorna o CPF no formato 000.000.000-00', () => {
      assert.equal(Cpf.create('52998224725').formatted, '529.982.247-25');
    });
  });
});
