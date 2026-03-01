import { Test, TestingModule } from '@nestjs/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { EventsService } from '../events/events.service';
import { SportsController } from './sports.controller';

describe('SportsController', () => {
  let controller: SportsController;
  let service: EventsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [SportsController],
      providers: [EventsService],
    }).compile();

    controller = module.get(SportsController);
    service = module.get(EventsService);
  });

  describe('getSports', () => {
    it('delegates to eventsService.getSports and wraps the result in { sports }', () => {
      vi.spyOn(service, 'getSports').mockReturnValue(['Cycling', 'Wrestling']);

      const result = controller.getSports();

      expect(result).toEqual({ sports: ['Cycling', 'Wrestling'] });
    });
  });
});
