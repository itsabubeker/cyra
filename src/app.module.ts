import { join } from 'node:path';
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ServeStaticModule } from '@nestjs/serve-static';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { AppController } from './app.controller.js';
import { AuthModule } from './auth/auth.module.js';
import { databaseOptions } from './database/database.config.js';
import { migrateWithBackup } from './database/migrate.js';
import { FilesModule } from './files/files.module.js';
import { JobsModule } from './jobs/jobs.module.js';
import { MetaDataModule } from './metadata/metadata.module.js';
import { MoviesModule } from './movies/movies.module.js';
import { ScannerModule } from './scanner/scanner.module.js';
import { UsersModule } from './users/users.module.js';

@Module({
  imports: [
    ScannerModule,
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) =>
        databaseOptions(config.get<string>('DB_PATH', 'data/media.db')),
      // Apply pending migrations on boot, so upgrading is just a restart.
      // Done here rather than with `migrationsRun` so the database can be
      // backed up first.
      dataSourceFactory: async (options) => {
        const dataSource = await new DataSource(options!).initialize();
        await migrateWithBackup(dataSource);
        return dataSource;
      },
    }),
    MoviesModule,
    MetaDataModule,
    FilesModule,
    AuthModule,
    UsersModule,
    JobsModule,
    ServeStaticModule.forRoot({
      rootPath: join(import.meta.dirname, '..', 'web', 'dist'),
      exclude: ['/api/{*path}', '/docs/{*path}'],
    }),
  ],
  controllers: [AppController],
})
export class AppModule {}
