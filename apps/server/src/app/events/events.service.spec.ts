import { Test, TestingModule } from '@nestjs/testing';
import { Event, LiveStat } from '@sports-event-explorer/shared-models';
import { beforeEach, describe, expect, it } from 'vitest';
import { EventsService } from './events.service';

// ── Shared fixtures ──────────────────────────────────────────────────────────

const liveEvent: Event = {
  id: 'evt-live',
  title: 'Live Match',
  sport: 'Wrestling',
  league: 'NCAA',
  status: 'live',
  startTime: '2026-03-01T10:00:00.000Z',
};

const liveEventCycling: Event = {
  id: 'evt-live-2',
  title: 'Live Championship Race',
  sport: 'Cycling',
  league: 'UCI',
  status: 'live',
  startTime: '2026-03-01T12:00:00.000Z',
};

const upcomingEvent: Event = {
  id: 'evt-upcoming',
  title: 'Upcoming Wrestling Championship',
  sport: 'Wrestling',
  league: 'NCAA',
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

// All four events used for filter/pagination tests
const allEvents = [liveEvent, liveEventCycling, upcomingEvent, completedEvent];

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
  (service as unknown as { sports: string[] }).sports = [
    ...new Set(events.map((e) => e.sport)),
  ].sort();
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
      //@ts-expect-error Accessing private method for testing
      const [result] = service.getAllMerged();

      expect(result.liveStats).toEqual({
        viewerCount: 12000,
        peakViewerCount: 15000,
        streamHealth: 'excellent',
        lastUpdated: '2026-03-01T10:05:00.000Z',
      });
      expect(
        (result.liveStats as unknown as { eventId?: string })?.eventId,
      ).toBeUndefined();
    });

    it('does not attach liveStats to upcoming events', () => {
      seedService(service, [upcomingEvent], [liveStat]);

      //@ts-expect-error Accessing private method for testing
      const [result] = service.getAllMerged();

      expect(result.liveStats).toBeUndefined();
    });

    it('does not attach liveStats to completed events', () => {
      seedService(service, [completedEvent], [liveStat]);

      //@ts-expect-error Accessing private method for testing
      const [result] = service.getAllMerged();

      expect(result.liveStats).toBeUndefined();
    });

    it('does not attach liveStats to a live event with no matching stat', () => {
      seedService(service, [liveEvent], []); // empty stats map

      //@ts-expect-error Accessing private method for testing
      const [result] = service.getAllMerged();

      expect(result.liveStats).toBeUndefined();
    });

    it('preserves all base event fields on merged events', () => {
      seedService(service, [liveEvent], [liveStat]);

      //@ts-expect-error Accessing private method for testing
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
      seedService(
        service,
        [liveEvent, upcomingEvent, completedEvent],
        [liveStat],
      );

      //@ts-expect-error Accessing private method for testing
      const results = service.getAllMerged();

      expect(results).toHaveLength(3);
    });
  });
});

describe('EventsService — findAll (story 2.3)', () => {
  let service: EventsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [EventsService],
    }).compile();

    service = module.get(EventsService);
    seedService(service, allEvents, [liveStat]);
  });

  it('no filters: returns all events with correct meta.total', () => {
    const result = service.findAll({});

    expect(result.data).toHaveLength(allEvents.length);
    expect(result.meta.total).toBe(allEvents.length);
    expect(result.meta.page).toBe(1);
    expect(result.meta.pageSize).toBe(20);
    expect(result.meta.totalPages).toBe(1);
  });

  it('status filter: returns only live events', () => {
    const result = service.findAll({ status: 'live' });

    expect(result.data).toHaveLength(2);
    expect(result.data.every((e) => e.status === 'live')).toBe(true);
    expect(result.meta.total).toBe(2);
  });

  it('sport filter: matches case-insensitively', () => {
    const result = service.findAll({ sport: 'wrestling' });

    expect(result.data).toHaveLength(2);
    expect(result.data.every((e) => e.sport === 'Wrestling')).toBe(true);
  });

  it('title filter: matches as case-insensitive substring', () => {
    const result = service.findAll({ title: 'championship' });

    // matches 'Live Championship Race' and 'Upcoming Wrestling Championship'
    expect(result.data).toHaveLength(2);
    expect(
      result.data.every((e) =>
        e.title.toLowerCase().includes('championship')
      )
    ).toBe(true);
  });

  it('combined filters: applies AND logic across status + sport', () => {
    const result = service.findAll({ status: 'live', sport: 'Wrestling' });

    expect(result.data).toHaveLength(1);
    expect(result.data[0].id).toBe('evt-live');
  });

  it('pagination: returns correct slice and accurate meta', () => {
    const result = service.findAll({ page: 2, pageSize: 2 });

    expect(result.data).toHaveLength(2);
    expect(result.data[0].id).toBe(allEvents[2].id);
    expect(result.data[1].id).toBe(allEvents[3].id);
    expect(result.meta).toEqual({ total: 4, page: 2, pageSize: 2, totalPages: 2 });
  });

  it('beyond last page: returns empty data with accurate meta', () => {
    const result = service.findAll({ page: 999, pageSize: 20 });

    expect(result.data).toHaveLength(0);
    expect(result.meta.total).toBe(allEvents.length);
    expect(result.meta.page).toBe(999);
    expect(result.meta.totalPages).toBe(1);
  });
});

describe('EventsService — findOne (story 2.4)', () => {
  let service: EventsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [EventsService],
    }).compile();

    service = module.get(EventsService);
    seedService(service, allEvents, [liveStat]);
  });

  it('returns the merged event when the id exists', () => {
    const result = service.findOne('evt-live');

    expect(result).toBeDefined();
    expect(result?.id).toBe('evt-live');
    expect(result?.title).toBe('Live Match');
  });

  it('attaches liveStats for a live event when found', () => {
    const result = service.findOne('evt-live');

    expect(result?.liveStats).toEqual({
      viewerCount: 12000,
      peakViewerCount: 15000,
      streamHealth: 'excellent',
      lastUpdated: '2026-03-01T10:05:00.000Z',
    });
  });

  it('returns undefined when the id does not exist', () => {
    const result = service.findOne('does-not-exist');

    expect(result).toBeUndefined();
  });
});

describe('EventsService — getSports (story 2.5)', () => {
  let service: EventsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [EventsService],
    }).compile();

    service = module.get(EventsService);
    // allEvents: Wrestling (×2), Cycling, MMA
    seedService(service, allEvents, []);
  });

  it('returns a sorted, deduplicated list of sport names', () => {
    const result = service.getSports();

    expect(result).toEqual(['Cycling', 'MMA', 'Wrestling']);
  });

  it('contains no duplicates when multiple events share a sport', () => {
    const result = service.getSports();

    expect(result.length).toBe(new Set(result).size);
  });
});
