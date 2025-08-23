import 'reflect-metadata';
import { container } from 'tsyringe';

beforeAll(() => {
  container.clearInstances();
  jest.clearAllMocks();
});

afterAll(() => {
  container.clearInstances();
  jest.clearAllMocks();
});
