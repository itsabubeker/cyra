import type { MigrationInterface, QueryRunner } from 'typeorm';

export class Init1795845607164 implements MigrationInterface {
  name = 'Init1795845607164';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Databases from before migrations existed were built by `synchronize`
    // and already have exactly this schema. Adopt them as they are, so
    // upgrading keeps every account, match and watch record.
    if (await queryRunner.hasTable('movie')) return;

    await queryRunner.query(
      `CREATE TABLE "movie" ("id" integer PRIMARY KEY AUTOINCREMENT NOT NULL, "tmdbId" integer NOT NULL, "title" varchar NOT NULL, "year" integer, "posterPath" varchar, "overview" text, "tagline" varchar, "runtime" integer, "backdropPath" varchar, "voteAverage" real, "voteCount" integer, "imdbId" varchar, CONSTRAINT "UQ_e67ea82f6973f5b9a6747fba346" UNIQUE ("tmdbId"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "user" ("id" integer PRIMARY KEY AUTOINCREMENT NOT NULL, "username" varchar NOT NULL, "passwordHash" varchar NOT NULL, "role" varchar CHECK( "role" IN ('admin','user') ) NOT NULL DEFAULT ('user'), "tokenVersion" integer NOT NULL DEFAULT (0), CONSTRAINT "UQ_78a916df40e02a9deb1c4b75edb" UNIQUE ("username"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "media_file" ("id" integer PRIMARY KEY AUTOINCREMENT NOT NULL, "relativePath" varchar NOT NULL, "parsedTitle" varchar NOT NULL, "parsedYear" integer, "sizeBytes" integer NOT NULL, "matchStatus" varchar CHECK( "matchStatus" IN ('unmatched','matched','manual') ) NOT NULL DEFAULT ('unmatched'), "matchScore" real, "movieId" integer, CONSTRAINT "UQ_68477fffbec8f56fdc14d37e5ac" UNIQUE ("relativePath"), CONSTRAINT "FK_15103ef5c6a3f1796bbc51f7bfc" FOREIGN KEY ("movieId") REFERENCES "movie" ("id") ON DELETE SET NULL ON UPDATE NO ACTION)`,
    );
    await queryRunner.query(
      `CREATE TABLE "watch_record" ("userId" integer NOT NULL, "movieId" integer NOT NULL, "watchedAt" datetime NOT NULL DEFAULT (datetime('now')), CONSTRAINT "FK_0bc600ad0941e51de70a191c4fc" FOREIGN KEY ("userId") REFERENCES "user" ("id") ON DELETE CASCADE ON UPDATE NO ACTION, CONSTRAINT "FK_bd61f8ff055253c8cac6b2ceada" FOREIGN KEY ("movieId") REFERENCES "movie" ("id") ON DELETE CASCADE ON UPDATE NO ACTION, PRIMARY KEY ("userId", "movieId"))`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "watch_record"`);
    await queryRunner.query(`DROP TABLE "media_file"`);
    await queryRunner.query(`DROP TABLE "user"`);
    await queryRunner.query(`DROP TABLE "movie"`);
  }
}
