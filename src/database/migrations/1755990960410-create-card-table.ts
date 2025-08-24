import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateCardTable1755990960410 implements MigrationInterface {
  name = 'CreateCardTable1755990960410';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX "public"."IDX_ac3811aaeffd9f5581ef644bcd"`,
    );
    await queryRunner.query(
      `CREATE TABLE "cards" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "type" character varying NOT NULL, "number" character varying NOT NULL, "cvv" character varying NOT NULL, "accountId" uuid NOT NULL, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), "isDeleted" boolean NOT NULL DEFAULT false, CONSTRAINT "PK_5f3269634705fdff4a9935860fc" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_997a421a0bac0513909d23a1c2" ON "people" ("document") `,
    );
    await queryRunner.query(
      `ALTER TABLE "cards" ADD CONSTRAINT "FK_feb35b86695f9af40d2c1ef1ba6" FOREIGN KEY ("accountId") REFERENCES "accounts"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "cards" DROP CONSTRAINT "FK_feb35b86695f9af40d2c1ef1ba6"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_997a421a0bac0513909d23a1c2"`,
    );
    await queryRunner.query(`DROP TABLE "cards"`);
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_ac3811aaeffd9f5581ef644bcd" ON "people" ("document") `,
    );
  }
}
