import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { MergedEvent, PaginatedEventsResponse } from '@sports-event-explorer/shared-models';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { EventsController } from './events.controller';
import { EventsService } from './events.service';

const mockPaginatedResponse: PaginatedEventsResponse = {
  data: [],
  meta: { total: 0, page: 1, pageSize: 20, totalPages: 0 },
};

const mockEvent: MergedEvent = {
  id: 'evt-0001',
  title: 'Test Event',
  sport: 'Wrestling',
  league: 'NCAA',
  status: 'upcoming',
  startTime: '2026-02-21T12:15:00.000Z',
};

describe('EventsController', () => {
  let controller: EventsController;
  let service: EventsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [EventsController],
      providers: [EventsService],
    }).compile();

    controller = module.get(EventsController);
    service = module.get(EventsService);
  });

  describe('getEvents', () => {
    it('delegates to eventsService.findAll with the query and returns the result', () => {
      const spy = vi.spyOn(service, 'findAll').mockReturnValue(mockPaginatedResponse);
      const query = { sport: 'Wrestling', status: 'live' as const };

      const result = controller.getEvents(query);

      expect(spy).toHaveBeenCalledWith(query);
      expect(result).toBe(mockPaginatedResponse);
    });
  });

  describe('getEvent', () => {
    it('returns the event when found', () => {
      vi.spyOn(service, 'findOne').mockReturnValue(mockEvent);

      const result = controller.getEvent('evt-0001');

      expect(result).toBe(mockEvent);
    });

    it('throws NotFoundException when the event does not exist', () => {
      vi.spyOn(service, 'findOne').mockReturnValue(undefined);

      expect(() => controller.getEvent('evt-9999')).toThrow(NotFoundException);
    });
  });

  describe('getSports', () => {
    it('delegates to eventsService.getSports and wraps the result in { sports }', () => {
      vi.spyOn(service, 'getSports').mockReturnValue(['Cycling', 'Wrestling']);

      const result = controller.getSports();

      expect(result).toEqual({ sports: ['Cycling', 'Wrestling'] });
    });
  });
});
