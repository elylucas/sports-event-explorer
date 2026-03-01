import { Injectable } from '@nestjs/common';
import {
  EventQuery,
  MergedEvent,
  PaginatedEventsResponse,
} from '@sports-event-explorer/shared-models';

@Injectable()
export class EventsService {
  findAll(_query: EventQuery): PaginatedEventsResponse {
    return { data: [], meta: { total: 0, page: 1, pageSize: 20, totalPages: 0 } };
  }

  findOne(_id: string): MergedEvent | undefined {
    return undefined;
  }

  getSports(): string[] {
    return [];
  }
}
