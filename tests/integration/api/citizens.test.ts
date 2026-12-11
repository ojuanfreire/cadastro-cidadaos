import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, it } from 'node:test';

import { App } from '../../../src/App.js';

describe('API de cidadãos', () => {
  let app: App;
  let baseUrl: string;

  beforeEach(async () => {
    app = App.create({
      databasePath: ':memory:',
      publicDirectory: fileURLToPath(new URL('../../../public', import.meta.url)),
    });
    baseUrl = `http://localhost:${String(await app.start(0))}/api/citizens`;
  });

  afterEach(async () => {
    await app.stop();
  });

  function register(body: unknown): Promise<Response> {
    return fetch(baseUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  }

  function search(query: string): Promise<Response> {
    return fetch(`${baseUrl}?q=${encodeURIComponent(query)}`);
  }

  describe('POST /api/citizens', () => {
    it('cadastra o cidadão e retorna os dados com o CPF formatado', async () => {
      const response = await register({ name: '  Maria da Silva ', cpf: '52998224725' });

      assert.equal(response.status, 201);
      assert.deepEqual(await response.json(), {
        data: { name: 'Maria da Silva', cpf: '529.982.247-25' },
      });
    });

    it('responde 409 quando o CPF já está cadastrado', async () => {
      await register({ name: 'Maria da Silva', cpf: '529.982.247-25' });

      const response = await register({ name: 'João Pereira', cpf: '52998224725' });

      assert.equal(response.status, 409);
      assert.deepEqual(await response.json(), {
        error: { message: 'Já existe um cidadão cadastrado com este CPF.', field: 'cpf' },
      });
    });

    it('responde 422 indicando o campo inválido', async () => {
      const invalidCpf = await register({ name: 'Maria da Silva', cpf: '111.111.111-11' });
      const invalidName = await register({ name: 'Maria', cpf: '529.982.247-25' });

      assert.equal(invalidCpf.status, 422);
      assert.deepEqual(await invalidCpf.json(), {
        error: { message: 'CPF inválido.', field: 'cpf' },
      });
      assert.equal(invalidName.status, 422);
      assert.deepEqual(await invalidName.json(), {
        error: { message: 'Informe o nome completo (nome e sobrenome).', field: 'name' },
      });
    });

    it('trata campos ausentes como não preenchidos', async () => {
      const response = await register({});

      assert.equal(response.status, 422);
      assert.deepEqual(await response.json(), {
        error: { message: 'O nome completo é obrigatório.', field: 'name' },
      });
    });

    it('responde 422 quando um campo não é texto', async () => {
      const response = await register({ name: 'Maria da Silva', cpf: 52998224725 });

      assert.equal(response.status, 422);
      assert.deepEqual(await response.json(), {
        error: { message: 'O valor informado deve ser um texto.', field: 'cpf' },
      });
    });

    it('responde 400 quando o corpo não é um objeto JSON', async () => {
      assert.equal((await register(['Maria da Silva', '52998224725'])).status, 400);
      assert.equal((await register('Maria da Silva')).status, 400);
      assert.equal((await fetch(baseUrl, { method: 'POST' })).status, 400);
    });
  });

  describe('GET /api/citizens', () => {
    beforeEach(async () => {
      await register({ name: 'Maria da Silva', cpf: '529.982.247-25' });
      await register({ name: 'João Pereira', cpf: '111.444.777-35' });
    });

    it('encontra pelo nome, ignorando acentos', async () => {
      const response = await search('joao');

      assert.equal(response.status, 200);
      assert.deepEqual(await response.json(), {
        data: [{ name: 'João Pereira', cpf: '111.444.777-35' }],
      });
    });

    it('encontra pelo CPF, com ou sem máscara', async () => {
      const expected = { data: [{ name: 'Maria da Silva', cpf: '529.982.247-25' }] };

      assert.deepEqual(await (await search('529.982.247-25')).json(), expected);
      assert.deepEqual(await (await search('52998224725')).json(), expected);
    });

    it('retorna uma lista vazia quando ninguém é encontrado', async () => {
      const response = await search('Fernanda');

      assert.equal(response.status, 200);
      assert.deepEqual(await response.json(), { data: [] });
    });

    it('responde 422 quando o termo de busca não é informado', async () => {
      const response = await fetch(baseUrl);

      assert.equal(response.status, 422);
      assert.deepEqual(await response.json(), {
        error: { message: 'Informe um nome ou CPF para pesquisar.', field: 'q' },
      });
    });
  });

  describe('interface', () => {
    it('serve a página de cadastro na raiz', async () => {
      const response = await fetch(new URL('/', baseUrl));

      assert.equal(response.status, 200);
      assert.match(await response.text(), /<title>Cadastro de Cidadãos<\/title>/);
    });
  });
});
