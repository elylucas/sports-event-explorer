import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { EventsController } from './events/events.controller';
import { EventsService } from './events/events.service';
import { SportsController } from './sports/sports.controller';

@Module({
  imports: [],
  controllers: [AppController, EventsController, SportsController],
  providers: [AppService, EventsService],
})
export class AppModule {}
