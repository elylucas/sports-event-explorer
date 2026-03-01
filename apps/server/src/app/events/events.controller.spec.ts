import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { MergedEvent, PaginatedEventsResponse } from '@sports-event-explorer/shared-models';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { EventQueryDto } from './dto/event-query.dto';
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

describe('EventQueryDto validation', () => {
  it('accepts valid status values', async () => {
    for (const status of ['upcoming', 'live', 'completed'] as const) {
      const dto = plainToInstance(EventQueryDto, { status });
      const errors = await validate(dto);
      expect(errors).toHaveLength(0);
    }
  });

  it('rejects an invalid status with a validation error (422)', async () => {
    const dto = plainToInstance(EventQueryDto, { status: 'invalid' });
    const errors = await validate(dto);

    expect(errors).toHaveLength(1);
    expect(errors[0].property).toBe('status');
    expect(errors[0].constraints?.['isIn']).toContain('upcoming, live, completed');
  });

  it('accepts a query with no fields (all optional)', async () => {
    const dto = plainToInstance(EventQueryDto, {});
    const errors = await validate(dto);
    expect(errors).toHaveLength(0);
  });

  it('coerces page and pageSize strings to numbers', () => {
    const dto = plainToInstance(EventQueryDto, { page: '2', pageSize: '10' });
    expect(dto.page).toBe(2);
    expect(dto.pageSize).toBe(10);
  });
});
