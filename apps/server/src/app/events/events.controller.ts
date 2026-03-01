import {
  Controller,
  Get,
  NotFoundException,
  Param,
  Query,
} from '@nestjs/common';
import {
  MergedEvent,
  PaginatedEventsResponse,
} from '@sports-event-explorer/shared-models';
import { EventQueryDto } from './dto/event-query.dto';
import { EventsService } from './events.service';

@Controller('events')
export class EventsController {
  constructor(private readonly eventsService: EventsService) {}

  @Get()
  getEvents(@Query() query: EventQueryDto): PaginatedEventsResponse {
    return this.eventsService.findAll(query);
  }

  @Get(':id')
  getEvent(@Param('id') id: string): MergedEvent {
    const event = this.eventsService.findOne(id);
    if (!event) throw new NotFoundException(`Event ${id} not found`);
    return event;
  }
}
