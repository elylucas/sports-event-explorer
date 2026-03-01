import { Controller, Get, NotFoundException, Param, Query } from '@nestjs/common';
import {
  EventQuery,
  MergedEvent,
  PaginatedEventsResponse,
} from '@sports-event-explorer/shared-models';
import { EventsService } from './events.service';

@Controller()
export class EventsController {
  constructor(private readonly eventsService: EventsService) {}

  @Get('events')
  getEvents(@Query() query: EventQuery): PaginatedEventsResponse {
    return this.eventsService.findAll(query);
  }

  @Get('events/:id')
  getEvent(@Param('id') id: string): MergedEvent {
    const event = this.eventsService.findOne(id);
    if (!event) throw new NotFoundException(`Event ${id} not found`);
    return event;
  }

  @Get('sports')
  getSports(): { sports: string[] } {
    return { sports: this.eventsService.getSports() };
  }
}
