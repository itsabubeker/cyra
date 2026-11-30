import { Logger } from '@nestjs/common';
import type { DataSource } from 'typeorm';

const logger = new Logger('Migrations');

/**
 * Applies pending migrations. If that would change a database that already
 * holds data, first saves a full copy next to it (`media.db.backup-<time>`),
 * so a self-hoster can always undo an upgrade by restoring one file.
 *
 * Returns the backup's path, or null when no backup was needed.
 */
export async function migrateWithBackup(
  dataSource: DataSource,
): Promise<string | null> {
  // Checked before showMigrations(), which creates the migrations table.
  const hasData = await hasTables(dataSource);
  if (!(await dataSource.showMigrations())) return null;

  const database = dataSource.options.database;
  let backupPath: string | null = null;
  if (hasData && typeof database === 'string' && database !== ':memory:') {
    backupPath = `${database}.backup-${new Date().toISOString().replace(/[:.]/g, '-')}`;
    // A consistent snapshot of the live database, unlike copying the file.
    await dataSource.query('VACUUM INTO ?', [backupPath]);
    logger.log(`Backed up the database to ${backupPath} before migrating`);
  }

  // One transaction: a failure leaves the database exactly as it was.
  const applied = await dataSource.runMigrations({ transaction: 'all' });
  for (const migration of applied) logger.log(`Applied ${migration.name}`);
  return backupPath;
}

async function hasTables(dataSource: DataSource): Promise<boolean> {
  const rows: unknown[] = await dataSource.query(
    `SELECT 1 FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' LIMIT 1`,
  );
  return rows.length > 0;
}
