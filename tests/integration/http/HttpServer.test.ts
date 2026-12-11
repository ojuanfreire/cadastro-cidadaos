import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, it, mock } from 'node:test';

import { ConflictError } from '../../../src/errors/ConflictError.js';
import { ValidationError } from '../../../src/errors/ValidationError.js';
import { HttpServer } from '../../../src/http/HttpServer.js';
import { Router } from '../../../src/http/Router.js';
import { StaticFileServer } from '../../../src/http/StaticFileServer.js';

describe('HttpServer', () => {
  let publicDirectory: string;
  let server: HttpServer;
  let baseUrl: string;

  before(async () => {
    publicDirectory = mkdtempSync(join(tmpdir(), 'cidadaos-'));
    writeFileSync(join(publicDirectory, 'index.html'), '<h1>Início</h1>');

    const router = new Router();
    router.post('/api/echo', ({ body }) => ({ statusCode: 201, data: body }));
    router.get('/api/query', ({ query }) => ({ statusCode: 200, data: query.get('q') }));
    router.get('/api/validation', () => {
      throw new ValidationError('name', 'Nome inválido.');
    });
    router.get('/api/conflict', () => {
      throw new ConflictError('cpf', 'CPF já cadastrado.');
    });
    router.get('/api/crash', () => {
      throw new Error('detalhe interno');
    });

    server = new HttpServer(router, new StaticFileServer(publicDirectory));
    baseUrl = `http://localhost:${String(await server.listen(0))}`;
  });

  after(async () => {
    await server.close();
    rmSync(publicDirectory, { recursive: true, force: true });
  });

  function postJson(path: string, body: string): Promise<Response> {
    return fetch(`${baseUrl}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
    });
  }

  describe('API', () => {
    it('envolve a resposta do handler em { data } e responde em JSON', async () => {
      const response = await postJson('/api/echo', '{"name":"Maria"}');

      assert.equal(response.status, 201);
      assert.equal(response.headers.get('content-type'), 'application/json; charset=utf-8');
      assert.deepEqual(await response.json(), { data: { name: 'Maria' } });
    });

    it('repassa a query string ao handler', async () => {
      const response = await fetch(`${baseUrl}/api/query?q=Jo%C3%A3o`);

      assert.deepEqual(await response.json(), { data: 'João' });
    });

    it('responde 400 quando o corpo não é um JSON válido', async () => {
      const response = await postJson('/api/echo', '{nome: Maria');

      assert.equal(response.status, 400);
      assert.deepEqual(await response.json(), {
        error: { message: 'O corpo da requisição deve ser um JSON válido.' },
      });
    });

    it('responde 413 quando o corpo excede o tamanho máximo', async () => {
      const response = await postJson('/api/echo', JSON.stringify('x'.repeat(11 * 1024)));

      assert.equal(response.status, 413);
    });

    it('responde 422 com o campo inválido para erros de validação', async () => {
      const response = await fetch(`${baseUrl}/api/validation`);

      assert.equal(response.status, 422);
      assert.deepEqual(await response.json(), {
        error: { message: 'Nome inválido.', field: 'name' },
      });
    });

    it('responde 409 com o campo em conflito', async () => {
      const response = await fetch(`${baseUrl}/api/conflict`);

      assert.equal(response.status, 409);
      assert.deepEqual(await response.json(), {
        error: { message: 'CPF já cadastrado.', field: 'cpf' },
      });
    });

    it('responde 500 sem expor detalhes do erro e registra o erro no log', async () => {
      const consoleError = mock.method(console, 'error', () => undefined);

      try {
        const response = await fetch(`${baseUrl}/api/crash`);

        assert.equal(response.status, 500);
        assert.deepEqual(await response.json(), {
          error: { message: 'Erro interno do servidor.' },
        });
        assert.equal(consoleError.mock.callCount(), 1);
      } finally {
        consoleError.mock.restore();
      }
    });

    it('responde 404 para rotas ou métodos não registrados', async () => {
      assert.equal((await fetch(`${baseUrl}/api/unknown`)).status, 404);
      assert.equal((await fetch(`${baseUrl}/api/query`, { method: 'DELETE' })).status, 404);
    });
  });

  describe('arquivos estáticos', () => {
    it('serve o index.html na raiz', async () => {
      const response = await fetch(baseUrl);

      assert.equal(response.status, 200);
      assert.equal(response.headers.get('content-type'), 'text/html; charset=utf-8');
      assert.equal(await response.text(), '<h1>Início</h1>');
    });

    it('responde 404 para arquivos inexistentes', async () => {
      assert.equal((await fetch(`${baseUrl}/missing.html`)).status, 404);
    });

    it('responde 404 para métodos diferentes de GET', async () => {
      assert.equal((await fetch(baseUrl, { method: 'POST' })).status, 404);
    });
  });
});
