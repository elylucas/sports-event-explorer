import { Test, TestingModule } from '@nestjs/testing';
import { Event, LiveStat } from '@sports-event-explorer/shared-models';
import { beforeEach, describe, expect, it } from 'vitest';
import { EventsService } from './events.service';

const liveEvent: Event = {
  id: 'evt-live',
  title: 'Live Match',
  sport: 'Wrestling',
  league: 'NCAA',
  status: 'live',
  startTime: '2026-03-01T10:00:00.000Z',
};

const upcomingEvent: Event = {
  id: 'evt-upcoming',
  title: 'Upcoming Race',
  sport: 'Cycling',
  league: 'UCI',
  status: 'upcoming',
  startTime: '2026-03-02T14:00:00.000Z',
};

const completedEvent: Event = {
  id: 'evt-completed',
  title: 'Completed Fight',
  sport: 'MMA',
  league: 'UFC',
  status: 'completed',
  startTime: '2026-02-28T20:00:00.000Z',
};

const liveStat: LiveStat = {
  eventId: 'evt-live',
  viewerCount: 12000,
  peakViewerCount: 15000,
  streamHealth: 'excellent',
  lastUpdated: '2026-03-01T10:05:00.000Z',
};

function seedService(
  service: EventsService,
  events: Event[],
  stats: LiveStat[]
) {
  // Bypass file I/O by setting private fields directly
  (service as unknown as { events: Event[] }).events = events;
  (service as unknown as { liveStatsMap: Map<string, LiveStat> }).liveStatsMap =
    new Map(stats.map((s) => [s.eventId, s]));
}

describe('EventsService — merge (story 2.2)', () => {
  let service: EventsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [EventsService],
    }).compile();

    service = module.get(EventsService);
  });

  describe('getAllMerged', () => {
    it('attaches liveStats (without eventId) to live events that have a matching stat', () => {
      seedService(service, [liveEvent], [liveStat]);

      const [result] = service.getAllMerged();

      expect(result.liveStats).toEqual({
        viewerCount: 12000,
        peakViewerCount: 15000,
        streamHealth: 'excellent',
        lastUpdated: '2026-03-01T10:05:00.000Z',
      });
      expect((result.liveStats as unknown as { eventId?: string })?.eventId).toBeUndefined();
    });

    it('does not attach liveStats to upcoming events', () => {
      seedService(service, [upcomingEvent], [liveStat]);

      const [result] = service.getAllMerged();

      expect(result.liveStats).toBeUndefined();
    });

    it('does not attach liveStats to completed events', () => {
      seedService(service, [completedEvent], [liveStat]);

      const [result] = service.getAllMerged();

      expect(result.liveStats).toBeUndefined();
    });

    it('does not attach liveStats to a live event with no matching stat', () => {
      seedService(service, [liveEvent], []); // empty stats map

      const [result] = service.getAllMerged();

      expect(result.liveStats).toBeUndefined();
    });

    it('preserves all base event fields on merged events', () => {
      seedService(service, [liveEvent], [liveStat]);

      const [result] = service.getAllMerged();

      expect(result).toMatchObject({
        id: liveEvent.id,
        title: liveEvent.title,
        sport: liveEvent.sport,
        league: liveEvent.league,
        status: liveEvent.status,
        startTime: liveEvent.startTime,
      });
    });

    it('returns all events in the collection', () => {
      seedService(service, [liveEvent, upcomingEvent, completedEvent], [liveStat]);

      const results = service.getAllMerged();

      expect(results).toHaveLength(3);
    });
  });
});
