import { fileURLToPath } from 'node:url';

import { App } from './App.js';

const port = Number(process.env.PORT ?? 3000);
const databasePath =
  process.env.DATABASE_PATH ?? fileURLToPath(new URL('../data/citizens.db', import.meta.url));
const publicDirectory = fileURLToPath(new URL('../public', import.meta.url));

const app = App.create({ databasePath, publicDirectory });
const listeningPort = await app.start(port);

console.log(`Servidor disponível em http://localhost:${String(listeningPort)}`);
