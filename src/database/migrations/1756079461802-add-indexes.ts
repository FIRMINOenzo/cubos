import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddIndexes1756079461802 implements MigrationInterface {
  name = 'AddIndexes1756079461802';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "transactions" ADD CONSTRAINT "UQ_f1d1a71d4edea2ba0feb3f2779d" UNIQUE ("revertedTransactionId")`,
    );
    await queryRunner.query(
      `ALTER TABLE "transactions" ADD CONSTRAINT "UQ_222437422a5c240609b933a5638" UNIQUE ("linkedTransactionId")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_person_document_deleted" ON "people" ("document", "isDeleted") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_account_person_deleted" ON "accounts" ("personId", "isDeleted") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_card_account_deleted" ON "cards" ("accountId", "isDeleted") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_26d8aec71ae9efbe468043cd2b" ON "transactions" ("accountId") `,
    );
    await queryRunner.query(
      `ALTER TABLE "transactions" ADD CONSTRAINT "FK_f1d1a71d4edea2ba0feb3f2779d" FOREIGN KEY ("revertedTransactionId") REFERENCES "transactions"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "transactions" ADD CONSTRAINT "FK_222437422a5c240609b933a5638" FOREIGN KEY ("linkedTransactionId") REFERENCES "transactions"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "transactions" DROP CONSTRAINT "FK_222437422a5c240609b933a5638"`,
    );
    await queryRunner.query(
      `ALTER TABLE "transactions" DROP CONSTRAINT "FK_f1d1a71d4edea2ba0feb3f2779d"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_26d8aec71ae9efbe468043cd2b"`,
    );
    await queryRunner.query(`DROP INDEX "public"."IDX_card_account_deleted"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_account_person_deleted"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_person_document_deleted"`,
    );
    await queryRunner.query(
      `ALTER TABLE "transactions" DROP CONSTRAINT "UQ_222437422a5c240609b933a5638"`,
    );
    await queryRunner.query(
      `ALTER TABLE "transactions" DROP CONSTRAINT "UQ_f1d1a71d4edea2ba0feb3f2779d"`,
    );
  }
}
