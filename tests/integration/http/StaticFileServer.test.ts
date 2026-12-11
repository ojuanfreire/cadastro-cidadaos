import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, it } from 'node:test';

import { StaticFileServer } from '../../../src/http/StaticFileServer.js';

describe('StaticFileServer', () => {
  let baseDirectory: string;
  let staticFiles: StaticFileServer;

  before(() => {
    baseDirectory = mkdtempSync(join(tmpdir(), 'cidadaos-'));
    const publicDirectory = join(baseDirectory, 'public');

    mkdirSync(publicDirectory);
    writeFileSync(join(publicDirectory, 'index.html'), '<h1>Início</h1>');
    writeFileSync(join(publicDirectory, 'styles.css'), 'body {}');
    writeFileSync(join(publicDirectory, 'citizens.db'), 'dados');
    writeFileSync(join(baseDirectory, 'outside.html'), 'segredo');

    staticFiles = new StaticFileServer(publicDirectory);
  });

  after(() => {
    rmSync(baseDirectory, { recursive: true, force: true });
  });

  it('serve o index.html na raiz', async () => {
    const file = await staticFiles.read('/');

    assert.ok(file);
    assert.equal(file.content.toString(), '<h1>Início</h1>');
    assert.equal(file.contentType, 'text/html; charset=utf-8');
  });

  it('serve arquivos com o Content-Type da extensão', async () => {
    const file = await staticFiles.read('/styles.css');

    assert.equal(file?.contentType, 'text/css; charset=utf-8');
  });

  it('não encontra arquivos inexistentes', async () => {
    assert.equal(await staticFiles.read('/missing.html'), undefined);
  });

  it('não serve arquivos com extensões fora da lista permitida', async () => {
    assert.equal(await staticFiles.read('/citizens.db'), undefined);
  });

  it('não serve arquivos fora da pasta pública', async () => {
    assert.equal(await staticFiles.read('/../outside.html'), undefined);
    assert.equal(await staticFiles.read('/..%2Foutside.html'), undefined);
    assert.equal(await staticFiles.read('/..%5Coutside.html'), undefined);
  });

  it('ignora caminhos com codificação inválida', async () => {
    assert.equal(await staticFiles.read('/%E0%A4%A.html'), undefined);
  });
});
