import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { MergedEvent, PaginatedEventsResponse } from '@sports-event-explorer/shared-models';
import { EventsApiService } from './events-api.service';

describe('EventsApiService', () => {
  let service: EventsApiService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(EventsApiService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  describe('getEvents()', () => {
    it('sends GET /api/events with no params when called with an empty query', () => {
      service.getEvents({}).subscribe();
      const req = httpMock.expectOne('/api/events');
      expect(req.request.method).toBe('GET');
      req.flush({ data: [], meta: { total: 0, page: 1, pageSize: 20, totalPages: 0 } });
    });

    it('builds correct query params from the EventQuery', () => {
      service
        .getEvents({ sport: 'Wrestling', status: 'live', page: 2, pageSize: 5 })
        .subscribe();
      const req = httpMock.expectOne((r) => r.url === '/api/events');
      expect(req.request.params.get('sport')).toBe('Wrestling');
      expect(req.request.params.get('status')).toBe('live');
      expect(req.request.params.get('page')).toBe('2');
      expect(req.request.params.get('pageSize')).toBe('5');
      req.flush({ data: [], meta: { total: 0, page: 2, pageSize: 5, totalPages: 0 } });
    });

    it('omits undefined fields from the query params', () => {
      service.getEvents({ sport: 'Cycling' }).subscribe();
      const req = httpMock.expectOne((r) => r.url === '/api/events');
      expect(req.request.params.has('status')).toBe(false);
      expect(req.request.params.has('title')).toBe(false);
      expect(req.request.params.has('page')).toBe(false);
      req.flush({ data: [], meta: { total: 0, page: 1, pageSize: 20, totalPages: 0 } });
    });

    it('returns the HTTP response as an Observable', () => {
      const mockResponse: PaginatedEventsResponse = {
        data: [
          {
            id: 'evt-1',
            title: 'Test Event',
            sport: 'Cycling',
            league: 'Pro',
            status: 'live',
            startTime: '2025-01-01T00:00:00Z',
            liveStats: {
              viewerCount: 1000,
              peakViewerCount: 1200,
              streamHealth: 'excellent',
              lastUpdated: '2025-01-01T01:00:00Z',
            },
          },
        ],
        meta: { total: 1, page: 1, pageSize: 20, totalPages: 1 },
      };

      let result: PaginatedEventsResponse | undefined;
      service.getEvents({}).subscribe((r) => (result = r));
      httpMock.expectOne('/api/events').flush(mockResponse);
      expect(result).toEqual(mockResponse);
    });
  });

  describe('getEvent(id)', () => {
    it('sends GET /api/events/:id', () => {
      service.getEvent('evt-0001').subscribe();
      const req = httpMock.expectOne('/api/events/evt-0001');
      expect(req.request.method).toBe('GET');
      req.flush({
        id: 'evt-0001',
        title: 'Test',
        sport: 'Cycling',
        league: 'Pro',
        status: 'upcoming',
        startTime: '2025-01-01T00:00:00Z',
      });
    });

    it('returns the mocked event as an Observable', () => {
      const mockEvent: MergedEvent = {
        id: 'evt-0001',
        title: 'Test',
        sport: 'Cycling',
        league: 'Pro',
        status: 'upcoming',
        startTime: '2025-01-01T00:00:00Z',
      };

      let result: MergedEvent | undefined;
      service.getEvent('evt-0001').subscribe((r) => (result = r));
      httpMock.expectOne('/api/events/evt-0001').flush(mockEvent);
      expect(result).toEqual(mockEvent);
    });
  });

  describe('getSports()', () => {
    it('sends GET /api/sports', () => {
      service.getSports().subscribe();
      const req = httpMock.expectOne('/api/sports');
      expect(req.request.method).toBe('GET');
      req.flush({ sports: ['Cycling', 'Wrestling'] });
    });

    it('returns the sports response as an Observable', () => {
      let result: { sports: string[] } | undefined;
      service.getSports().subscribe((r) => (result = r));
      httpMock.expectOne('/api/sports').flush({ sports: ['Cycling', 'Wrestling'] });
      expect(result).toEqual({ sports: ['Cycling', 'Wrestling'] });
    });
  });
});
