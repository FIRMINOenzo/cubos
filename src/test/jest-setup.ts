import 'reflect-metadata';
import * as jestMocks from './jest-mocks';
import { setupTestContainer, clearTestContainer } from './container-test-setup';

beforeEach(() => {
  jestMocks.clearAllMocksAndInstances();
  setupTestContainer();
});

afterEach(() => {
  clearTestContainer();
});
