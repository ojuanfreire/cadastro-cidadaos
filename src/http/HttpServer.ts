import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';

import { ConflictError } from '../errors/ConflictError.js';
import { ValidationError } from '../errors/ValidationError.js';
import { HttpError } from './HttpError.js';
import type { Router } from './Router.js';
import type { StaticFileServer } from './StaticFileServer.js';

export class HttpServer {
  private static readonly API_PREFIX = '/api/';
  private static readonly MAX_BODY_BYTES = 10 * 1024;
  private static readonly SECURITY_HEADERS = { 'X-Content-Type-Options': 'nosniff' };

  private readonly server: Server;

  public constructor(
    private readonly router: Router,
    private readonly staticFiles: StaticFileServer,
  ) {
    this.server = createServer((request, response) => {
      void this.handle(request, response);
    });
  }

  public listen(port: number): Promise<number> {
    return new Promise((resolve, reject) => {
      this.server.once('error', reject);
      this.server.listen(port, () => {
        resolve((this.server.address() as AddressInfo).port);
      });
    });
  }

  public close(): Promise<void> {
    return new Promise((resolve, reject) => {
      this.server.close((error) => {
        if (error) {
          reject(error);
        } else {
          resolve();
        }
      });
    });
  }

  private async handle(request: IncomingMessage, response: ServerResponse): Promise<void> {
    try {
      const url = new URL(request.url ?? '/', 'http://localhost');
      const method = request.method ?? 'GET';

      if (url.pathname.startsWith(HttpServer.API_PREFIX)) {
        await this.handleApi(method, url, request, response);
      } else {
        await this.handleStatic(method, url.pathname, response);
      }
    } catch (error) {
      HttpServer.sendError(response, error);
    }
  }

  private async handleApi(
    method: string,
    url: URL,
    request: IncomingMessage,
    response: ServerResponse,
  ): Promise<void> {
    const handler = this.router.resolve(method, url.pathname);
    const body = HttpServer.parseJson(await HttpServer.readBody(request));
    const { statusCode, data } = handler({ query: url.searchParams, body });

    HttpServer.sendJson(response, statusCode, { data });
  }

  private async handleStatic(
    method: string,
    pathname: string,
    response: ServerResponse,
  ): Promise<void> {
    const file = method === 'GET' ? await this.staticFiles.read(pathname) : undefined;

    if (!file) {
      throw new HttpError(404, 'Página não encontrada.');
    }

    response
      .writeHead(200, { 'Content-Type': file.contentType, ...HttpServer.SECURITY_HEADERS })
      .end(file.content);
  }

  private static readBody(request: IncomingMessage): Promise<string> {
    return new Promise((resolve, reject) => {
      const chunks: Buffer[] = [];
      let size = 0;

      request.on('data', (chunk: Buffer) => {
        size += chunk.length;

        if (size > HttpServer.MAX_BODY_BYTES) {
          // A leitura não é interrompida. O restante do corpo é descartado,
          // para que a resposta 413 ainda chegue ao cliente.
          reject(new HttpError(413, 'O corpo da requisição excede o tamanho máximo permitido.'));
          return;
        }

        chunks.push(chunk);
      });
      request.on('end', () => {
        resolve(Buffer.concat(chunks).toString('utf8'));
      });
      request.on('error', reject);
    });
  }

  private static parseJson(text: string): unknown {
    if (text === '') {
      return undefined;
    }

    try {
      return JSON.parse(text) as unknown;
    } catch {
      throw new HttpError(400, 'O corpo da requisição deve ser um JSON válido.');
    }
  }

  private static sendError(response: ServerResponse, error: unknown): void {
    if (error instanceof ValidationError) {
      HttpServer.sendJson(response, 422, { error: { message: error.message, field: error.field } });
      return;
    }

    if (error instanceof ConflictError) {
      HttpServer.sendJson(response, 409, { error: { message: error.message, field: error.field } });
      return;
    }

    if (error instanceof HttpError) {
      HttpServer.sendJson(response, error.statusCode, { error: { message: error.message } });
      return;
    }

    console.error(error);
    HttpServer.sendJson(response, 500, { error: { message: 'Erro interno do servidor.' } });
  }

  private static sendJson(response: ServerResponse, statusCode: number, body: unknown): void {
    response
      .writeHead(statusCode, {
        'Content-Type': 'application/json; charset=utf-8',
        ...HttpServer.SECURITY_HEADERS,
      })
      .end(JSON.stringify(body));
  }
}
