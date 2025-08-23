import 'reflect-metadata';
import { container } from 'tsyringe';
import * as jestMocks from './jest-mocks';

beforeAll(() => {
  container.clearInstances();
  jestMocks.clearAllMocksAndInstances();
});

afterAll(() => {
  container.clearInstances();
  jestMocks.clearAllMocksAndInstances();
});

beforeEach(() => {
  jestMocks.clearAllMocksAndInstances();
});

afterEach(() => {
  container.clearInstances();
});
