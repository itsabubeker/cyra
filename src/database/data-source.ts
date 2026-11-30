import { DataSource } from 'typeorm';
import { databaseOptions } from './database.config.js';

// Used only by the TypeORM CLI (`npm run migration:*`), which runs outside
// Nest. The app builds its own connection in app.module.ts.
export default new DataSource(
  databaseOptions(process.env.DB_PATH ?? 'data/media.db'),
);
