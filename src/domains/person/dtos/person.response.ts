// TODO: Add swagger decorators

import { Person } from 'src/database/entities';

export class PersonResponse {
  id: string;
  name: string;
  document: string;
  createdAt: Date;
  updatedAt: Date;

  constructor(person: Person) {
    this.id = person.id;
    this.name = person.name;
    this.document = person.document;
    this.createdAt = person.createdAt;
    this.updatedAt = person.updatedAt;
  }
}
