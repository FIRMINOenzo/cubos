import { Card } from '../../../database/entities';

export class CardResponse {
  id: string;
  type: string;
  number: string;
  cvv: string;
  createdAt: Date;
  updatedAt: Date;

  constructor(card: Card, showFullNumber: boolean = false) {
    this.id = card.id;
    this.type = card.type;
    this.number = showFullNumber ? card.number : card.number.slice(-4);
    this.cvv = card.cvv;
    this.createdAt = card.createdAt;
    this.updatedAt = card.updatedAt;
  }
}
