import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NO_ERRORS_SCHEMA, signal } from '@angular/core';
import { EventsPageComponent } from './events-page';
import { EventsStore } from '../../store/events.store';

const makeMockStore = () => ({
  events: signal<unknown[]>([]),
  sports: signal<string[]>([]),
  meta: signal({ total: 0, page: 1, pageSize: 20, totalPages: 0 }),
  loading: signal(false),
  error: signal<string | null>(null),
  currentQuery: signal({}),
  loadSports: vi.fn(),
  loadEvents: vi.fn(),
  refresh: vi.fn(),
});

describe('EventsPageComponent', () => {
  let fixture: ComponentFixture<EventsPageComponent>;
  let component: EventsPageComponent;
  let mockStore: ReturnType<typeof makeMockStore>;

  beforeEach(async () => {
    mockStore = makeMockStore();

    await TestBed.configureTestingModule({
      imports: [EventsPageComponent],
      providers: [{ provide: EventsStore, useValue: mockStore }],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();

    fixture = TestBed.createComponent(EventsPageComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  describe('init', () => {
    it('calls loadSports() on init', () => {
      expect(mockStore.loadSports).toHaveBeenCalledTimes(1);
    });

    it('calls loadEvents({}) on init', () => {
      expect(mockStore.loadEvents).toHaveBeenCalledWith({});
    });
  });

  describe('onFiltersChanged()', () => {
    it('calls loadEvents with the filter query and page 1', () => {
      mockStore.loadEvents.mockClear();
      component.onFiltersChanged({ status: 'live' });
      expect(mockStore.loadEvents).toHaveBeenCalledWith({ status: 'live', page: 1 });
    });

    it('calls loadEvents with combined filters and resets to page 1', () => {
      mockStore.loadEvents.mockClear();
      component.onFiltersChanged({ sport: 'Wrestling', title: 'Championship' });
      expect(mockStore.loadEvents).toHaveBeenCalledWith({
        sport: 'Wrestling',
        title: 'Championship',
        page: 1,
      });
    });

    it('calls loadEvents with empty query when all filters cleared', () => {
      mockStore.loadEvents.mockClear();
      component.onFiltersChanged({});
      expect(mockStore.loadEvents).toHaveBeenCalledWith({ page: 1 });
    });
  });

  describe('onPageChanged()', () => {
    it('calls loadEvents with updated page merged into current query', () => {
      mockStore.currentQuery.set({ status: 'live', sport: 'Wrestling' });
      mockStore.loadEvents.mockClear();

      component.onPageChanged(3);

      expect(mockStore.loadEvents).toHaveBeenCalledWith({
        status: 'live',
        sport: 'Wrestling',
        page: 3,
      });
    });

    it('calls loadEvents with page 2 when current query is empty', () => {
      mockStore.loadEvents.mockClear();
      component.onPageChanged(2);
      expect(mockStore.loadEvents).toHaveBeenCalledWith({ page: 2 });
    });
  });

  describe('error state', () => {
    it('shows an error message when store.error() is set', () => {
      mockStore.error.set('Network error');
      fixture.detectChanges();
      const errorEl = fixture.nativeElement.querySelector('.error-banner');
      expect(errorEl).not.toBeNull();
      expect(errorEl.textContent).toContain('Network error');
    });

    it('hides the error banner when store.error() is null', () => {
      mockStore.error.set(null);
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('.error-banner')).toBeNull();
    });
  });
});
