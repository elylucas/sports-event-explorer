import { Controller, Get } from '@nestjs/common';
import { EventsService } from '../events/events.service';

@Controller('sports')
export class SportsController {
  constructor(private readonly eventsService: EventsService) {}

  @Get()
  getSports(): { sports: string[] } {
    return { sports: this.eventsService.getSports() };
  }
}
