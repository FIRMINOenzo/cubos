import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateAccountTable1755977464880 implements MigrationInterface {
  name = 'CreateAccountTable1755977464880';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "accounts" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "branch" character varying NOT NULL, "account" character varying NOT NULL, "personId" uuid NOT NULL, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), "isDeleted" boolean NOT NULL DEFAULT false, CONSTRAINT "PK_accounts_id" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_4d56d52597e38ed7249847e096" ON "accounts" ("account") `,
    );
    await queryRunner.query(
      `ALTER TABLE "accounts" ADD CONSTRAINT "FK_6a674076984e98f80ef5332d995" FOREIGN KEY ("personId") REFERENCES "people"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "accounts" DROP CONSTRAINT "FK_6a674076984e98f80ef5332d995"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_4d56d52597e38ed7249847e096"`,
    );
    await queryRunner.query(`DROP TABLE "accounts"`);
  }
}
