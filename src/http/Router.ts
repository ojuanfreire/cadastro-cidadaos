import { HttpError } from './HttpError.js';

export interface HttpRequest {
  query: URLSearchParams;
  body: unknown;
}

export interface HttpResponse {
  statusCode: number;
  data: unknown;
}

export type RouteHandler = (request: HttpRequest) => HttpResponse;

export class Router {
  private readonly handlers = new Map<string, RouteHandler>();

  public get(path: string, handler: RouteHandler): void {
    this.handlers.set(Router.routeKey('GET', path), handler);
  }

  public post(path: string, handler: RouteHandler): void {
    this.handlers.set(Router.routeKey('POST', path), handler);
  }

  public resolve(method: string, path: string): RouteHandler {
    const handler = this.handlers.get(Router.routeKey(method, path));

    if (!handler) {
      throw new HttpError(404, 'Recurso não encontrado.');
    }

    return handler;
  }

  private static routeKey(method: string, path: string): string {
    return `${method} ${path}`;
  }
}
