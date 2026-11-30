import { mkdtemp, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DataSource } from 'typeorm';
import { User } from '../users/entities/user.entity.js';
import { databaseOptions, entities } from './database.config.js';
import { migrateWithBackup } from './migrate.js';

describe('migrateWithBackup', () => {
  let dir: string;
  let open: DataSource[];

  const connect = async (database: string, synchronize = false) => {
    const ds = new DataSource({ ...databaseOptions(database), synchronize });
    open.push(await ds.initialize());
    return ds;
  };
  const backups = async () =>
    (await readdir(dir)).filter((f) => f.includes('.backup-'));
  const migrationNames = async (ds: DataSource) =>
    (await ds.query<{ name: string }[]>('SELECT name FROM migrations')).map(
      (r) => r.name,
    );

  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), 'cyra-migrate-'));
    open = [];
  });

  afterEach(async () => {
    for (const ds of open) if (ds.isInitialized) await ds.destroy();
    await rm(dir, { recursive: true, force: true });
  });

  it('builds a fresh database without a backup', async () => {
    const ds = await connect(join(dir, 'media.db'));

    expect(await migrateWithBackup(ds)).toBeNull();
    expect(await backups()).toEqual([]);
    expect(await migrationNames(ds)).toEqual(['Init1795845607164']);
    expect(await ds.getRepository(User).count()).toBe(0);
  });

  it('backs up a database with data before migrating it', async () => {
    const db = join(dir, 'media.db');
    // A database from before migrations existed, built by `synchronize`.
    const legacy = await connect(db, true);
    await legacy
      .getRepository(User)
      .save({ username: 'admin', passwordHash: 'x' });
    await legacy.destroy();

    const ds = await connect(db);
    const backupPath = await migrateWithBackup(ds);

    expect(backupPath).toMatch(/media\.db\.backup-/);
    expect(await backups()).toHaveLength(1);
    expect(await migrationNames(ds)).toEqual(['Init1795845607164']);
    expect(await ds.getRepository(User).count()).toBe(1);

    // The backup is the database as it was: same data, not yet migrated.
    const backup = await connect(backupPath!);
    expect(await backup.getRepository(User).count()).toBe(1);
    expect(await migrationNames(backup)).toEqual([]);
  });

  it('does nothing when no migration is pending', async () => {
    const db = join(dir, 'media.db');
    await migrateWithBackup(await connect(db));

    expect(await migrateWithBackup(await connect(db))).toBeNull();
    expect(await backups()).toEqual([]);
  });

  it('never backs up an in-memory database', async () => {
    const ds = new DataSource({
      type: 'better-sqlite3',
      database: ':memory:',
      entities,
      migrations: databaseOptions(':memory:').migrations,
      synchronize: true,
    });
    open.push(await ds.initialize());

    expect(await migrateWithBackup(ds)).toBeNull();
    expect(await migrationNames(ds)).toEqual(['Init1795845607164']);
  });
});
