import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';

export interface StaticFile {
  content: Buffer;
  contentType: string;
}

export class StaticFileServer {
  private static readonly CONTENT_TYPES = new Map([
    ['.html', 'text/html; charset=utf-8'],
    ['.css', 'text/css; charset=utf-8'],
    ['.js', 'text/javascript; charset=utf-8'],
  ]);

  private readonly rootDirectory: string;

  public constructor(rootDirectory: string) {
    this.rootDirectory = resolve(rootDirectory);
  }

  public async read(urlPath: string): Promise<StaticFile | undefined> {
    const filePath = this.toFilePath(urlPath);
    const contentType = filePath && StaticFileServer.CONTENT_TYPES.get(extname(filePath));

    if (!filePath || !contentType) {
      return undefined;
    }

    try {
      return { content: await readFile(filePath), contentType };
    } catch (error) {
      const { code } = error as NodeJS.ErrnoException;

      if (code === 'ENOENT' || code === 'EISDIR') {
        return undefined;
      }

      throw error;
    }
  }

  private toFilePath(urlPath: string): string | undefined {
    let decodedPath: string;

    try {
      decodedPath = decodeURIComponent(urlPath);
    } catch {
      return undefined;
    }

    const relativePath = decodedPath === '/' ? 'index.html' : `.${decodedPath}`;
    const filePath = resolve(this.rootDirectory, relativePath);

    // Bloqueia path traversal. Caminhos como "/../" e "/..%2F" levariam para fora da pasta pública.
    return filePath.startsWith(this.rootDirectory + sep) ? filePath : undefined;
  }
}
