import type { DataSourceOptions } from 'typeorm';
import { MediaFile } from '../movies/entities/media-file.entity.js';
import { Movie } from '../movies/entities/movie.entity.js';
import { WatchRecord } from '../movies/entities/watch-record.entity.js';
import { User } from '../users/entities/user.entity.js';
import { Init1795845607164 } from './migrations/1795845607164-Init.js';

// Listed explicitly (not auto-loaded) so the app and the migration CLI always
// see the same schema. An entity used in forFeature() but missing here fails
// at startup instead of silently getting no migration.
export const entities = [Movie, MediaFile, WatchRecord, User];

// Oldest first. Add each new file from `npm run migration:generate` here.
export const migrations = [Init1795845607164];

export function databaseOptions(database: string): DataSourceOptions {
  return { type: 'better-sqlite3', database, entities, migrations };
}
