import 'reflect-metadata';
import { config } from '../config/environment';
import { DataSource } from 'typeorm';

let testDataSource: DataSource;

export const setupTestDatabase = async (): Promise<DataSource> => {
  testDataSource = new DataSource({
    type: 'postgres',
    host: config.database.host,
    port: config.database.port,
    username: config.database.username,
    password: config.database.password,
    database: config.database.database,
    schema: 'tests',
    synchronize: true,
    logging: false,
    entities: [__dirname + '/../database/entities/*.ts'],
    migrations: [__dirname + '/../database/migrations/*.ts'],
  });

  await testDataSource.initialize();
  return testDataSource;
};

export const cleanupTestDatabase = async (): Promise<void> => {
  if (testDataSource?.isInitialized) {
    await testDataSource.destroy();
  }
};

export const clearDatabase = async (): Promise<void> => {
  if (testDataSource?.isInitialized) {
    const entities = testDataSource.entityMetadatas;

    for (const entity of entities) {
      const repository = testDataSource.getRepository(entity.name);
      await repository.query(
        `TRUNCATE TABLE tests."${entity.tableName}" RESTART IDENTITY CASCADE;`,
      );
    }
  }
};

export { testDataSource };

beforeAll(async () => {
  await setupTestDatabase();
});

afterAll(async () => {
  await cleanupTestDatabase();
});

afterEach(async () => {
  await clearDatabase();
});
