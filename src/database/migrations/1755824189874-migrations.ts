import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migrations1755824189874 implements MigrationInterface {
  name = 'Migrations1755824189874';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "api_tokens" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "provider" character varying(100) NOT NULL, "tokenType" character varying(100) NOT NULL, "token" text NOT NULL, "expiresAt" TIMESTAMP, "metadata" json, "isActive" boolean NOT NULL DEFAULT true, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_c587455266b5fa8dace7194caac" PRIMARY KEY ("id"))`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "api_tokens"`);
  }
}
