import { CitizenController } from './controllers/CitizenController.js';
import { Database } from './database/Database.js';
import { HttpServer } from './http/HttpServer.js';
import { Router } from './http/Router.js';
import { StaticFileServer } from './http/StaticFileServer.js';
import { SqliteCitizenRepository } from './repositories/SqliteCitizenRepository.js';
import { CitizenService } from './services/CitizenService.js';

export interface AppConfig {
  databasePath: string;
  publicDirectory: string;
}

export class App {
  private constructor(
    private readonly database: Database,
    private readonly server: HttpServer,
  ) {}

  public static create(config: AppConfig): App {
    const database = Database.open(config.databasePath);
    const repository = new SqliteCitizenRepository(database.connection);
    const citizenController = new CitizenController(new CitizenService(repository));

    const router = new Router();
    router.post('/api/citizens', (request) => citizenController.create(request));
    router.get('/api/citizens', (request) => citizenController.search(request));

    const server = new HttpServer(router, new StaticFileServer(config.publicDirectory));

    return new App(database, server);
  }

  public start(port: number): Promise<number> {
    return this.server.listen(port);
  }

  public async stop(): Promise<void> {
    await this.server.close();
    this.database.close();
  }
}
