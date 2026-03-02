import { Module } from '@nestjs/common';
import { EventsController } from './events/events.controller';
import { EventsService } from './events/events.service';
import { SportsController } from './sports/sports.controller';

@Module({
  imports: [],
  controllers: [EventsController, SportsController],
  providers: [EventsService],
})
export class AppModule {}
