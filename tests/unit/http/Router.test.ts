import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { Router, type RouteHandler } from '../../../src/http/Router.js';

const listHandler: RouteHandler = () => ({ statusCode: 200, data: [] });
const createHandler: RouteHandler = () => ({ statusCode: 201, data: {} });

describe('Router', () => {
  const router = new Router();
  router.get('/api/citizens', listHandler);
  router.post('/api/citizens', createHandler);

  it('retorna o handler registrado para o método e o caminho', () => {
    assert.equal(router.resolve('GET', '/api/citizens'), listHandler);
    assert.equal(router.resolve('POST', '/api/citizens'), createHandler);
  });

  it('lança 404 quando não há rota para o método e o caminho', () => {
    const notFound = { name: 'HttpError', statusCode: 404 };

    assert.throws(() => router.resolve('GET', '/api/unknown'), notFound);
    assert.throws(() => router.resolve('DELETE', '/api/citizens'), notFound);
  });
});
