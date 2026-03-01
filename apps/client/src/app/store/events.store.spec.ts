import { beforeEach, describe, expect, it, vi } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { Subject, of, throwError } from 'rxjs';
import {
  MergedEvent,
  PaginatedEventsResponse,
} from '@sports-event-explorer/shared-models';
import { EventsApiService } from '../services/events-api.service';
import { EventsStore } from './events.store';

const mockEvent: MergedEvent = {
  id: 'evt-1',
  title: 'Test Event',
  sport: 'Cycling',
  league: 'Pro',
  status: 'upcoming',
  startTime: '2025-01-01T00:00:00Z',
};

const mockMeta = { total: 1, page: 1, pageSize: 20, totalPages: 1 };

const mockResponse: PaginatedEventsResponse = {
  data: [mockEvent],
  meta: mockMeta,
};

describe('EventsStore', () => {
  let store: InstanceType<typeof EventsStore>;
  let mockApi: {
    getEvents: ReturnType<typeof vi.fn>;
    getEvent: ReturnType<typeof vi.fn>;
    getSports: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    mockApi = {
      getEvents: vi.fn().mockReturnValue(of(mockResponse)),
      getEvent: vi.fn(),
      getSports: vi.fn().mockReturnValue(of({ sports: ['Cycling', 'Wrestling'] })),
    };

    TestBed.configureTestingModule({
      providers: [{ provide: EventsApiService, useValue: mockApi }],
    });

    store = TestBed.inject(EventsStore);
  });

  describe('loadSports()', () => {
    it('populates store.sports() from the API response', () => {
      store.loadSports();
      TestBed.flushEffects();
      expect(store.sports()).toEqual(['Cycling', 'Wrestling']);
    });

    it('sets error when the API call fails', () => {
      mockApi.getSports.mockReturnValue(throwError(() => new Error('Network error')));
      store.loadSports();
      TestBed.flushEffects();
      expect(store.error()).toBe('Network error');
    });
  });

  describe('loadEvents()', () => {
    it('sets loading to true while the call is in flight, false after it resolves', () => {
      const subject = new Subject<PaginatedEventsResponse>();
      mockApi.getEvents.mockReturnValue(subject);

      store.loadEvents({});
      expect(store.loading()).toBe(true);

      subject.next(mockResponse);
      expect(store.loading()).toBe(false);
    });

    it('populates store.events() and store.meta() from the response', () => {
      store.loadEvents({});
      TestBed.flushEffects();
      expect(store.events()).toEqual([mockEvent]);
      expect(store.meta()).toEqual(mockMeta);
    });

    it('stores the query in store.currentQuery()', () => {
      const query = { sport: 'Cycling', status: 'live' as const };
      store.loadEvents(query);
      TestBed.flushEffects();
      expect(store.currentQuery()).toEqual(query);
    });

    it('sets error and clears loading when the API call fails', () => {
      mockApi.getEvents.mockReturnValue(throwError(() => new Error('Server error')));
      store.loadEvents({});
      TestBed.flushEffects();
      expect(store.error()).toBe('Server error');
      expect(store.loading()).toBe(false);
    });
  });

  describe('refresh()', () => {
    it('re-calls getEvents() with the last used query — no args required', () => {
      const query = { sport: 'Wrestling', page: 2 };
      store.loadEvents(query);
      TestBed.flushEffects();

      mockApi.getEvents.mockClear();
      store.refresh();
      TestBed.flushEffects();

      expect(mockApi.getEvents).toHaveBeenCalledTimes(1);
      expect(mockApi.getEvents).toHaveBeenCalledWith(query);
    });
  });
});
