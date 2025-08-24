import { CardResponse } from './card.response';

export class PaginationInfo {
  itemsPerPage: number;
  currentPage: number;

  constructor(itemsPerPage: number, currentPage: number) {
    this.itemsPerPage = itemsPerPage;
    this.currentPage = currentPage;
  }
}

export class PaginatedCardsResponse {
  cards: CardResponse[];
  pagination: PaginationInfo;

  constructor(
    cards: CardResponse[],
    itemsPerPage: number,
    currentPage: number,
  ) {
    this.cards = cards;
    this.pagination = new PaginationInfo(itemsPerPage, currentPage);
  }
}
