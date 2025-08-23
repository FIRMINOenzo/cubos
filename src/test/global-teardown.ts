import 'reflect-metadata';
import { container } from 'tsyringe';

export default function globalTeardown() {
  container.clearInstances();
}
