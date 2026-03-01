import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { EventQuery } from '@sports-event-explorer/shared-models';
import { FilterBarComponent } from './filter-bar';

describe('FilterBarComponent', () => {
  let fixture: ComponentFixture<FilterBarComponent>;
  let component: FilterBarComponent;
  let emitted: EventQuery[];

  const SPORTS = ['Basketball', 'Wrestling', 'Swimming'];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FilterBarComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(FilterBarComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('sports', SPORTS);
    fixture.detectChanges();

    // Collect all emissions for the duration of each test
    emitted = [];
    component.filtersChanged.subscribe((q) => emitted.push(q));
  });

  describe('liveOnly toggle', () => {
    it('emits { status: "live" } immediately when toggled on', () => {
      component.filterForm.controls.liveOnly.setValue(true);
      expect(emitted).toHaveLength(1);
      expect(emitted[0]).toEqual({ status: 'live' });
    });

    it('emits {} when toggled back off', () => {
      component.filterForm.controls.liveOnly.setValue(true);
      emitted.length = 0;

      component.filterForm.controls.liveOnly.setValue(false);
      expect(emitted).toHaveLength(1);
      expect(emitted[0]).toEqual({});
    });

    it('does not include status when liveOnly is false', () => {
      component.filterForm.controls.liveOnly.setValue(false);
      expect(emitted[0]).not.toHaveProperty('status');
    });
  });

  describe('sport dropdown', () => {
    it('emits { sport: "Wrestling" } immediately when a sport is selected', () => {
      component.filterForm.controls.sport.setValue('Wrestling');
      expect(emitted).toHaveLength(1);
      expect(emitted[0]).toEqual({ sport: 'Wrestling' });
    });

    it('omits sport from the query when cleared (set to null)', () => {
      component.filterForm.controls.sport.setValue('Wrestling');
      emitted.length = 0;

      component.filterForm.controls.sport.setValue(null);
      expect(emitted).toHaveLength(1);
      expect(emitted[0]).not.toHaveProperty('sport');
    });
  });

  describe('title search (debounced)', () => {
    // debounceTime calls setTimeout lazily (when a value arrives), so setting up
    // fake timers here — after ngOnInit but before setValue — patches the right call.
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    it('does not emit immediately when title changes', () => {
      component.filterForm.controls.title.setValue('swim');
      expect(emitted).toHaveLength(0);
    });

    it('emits { title } after 300ms debounce', () => {
      component.filterForm.controls.title.setValue('swim');
      vi.advanceTimersByTime(300);
      expect(emitted).toHaveLength(1);
      expect(emitted[0]).toEqual({ title: 'swim' });
    });

    it('only emits once when typing rapidly (debounce collapses keystrokes)', () => {
      component.filterForm.controls.title.setValue('s');
      vi.advanceTimersByTime(100);
      component.filterForm.controls.title.setValue('sw');
      vi.advanceTimersByTime(100);
      component.filterForm.controls.title.setValue('swim');
      vi.advanceTimersByTime(300);
      expect(emitted).toHaveLength(1);
      expect(emitted[0]).toEqual({ title: 'swim' });
    });

    it('omits title from the query when cleared', () => {
      component.filterForm.controls.title.setValue('swim');
      vi.advanceTimersByTime(300);
      emitted.length = 0;

      component.filterForm.controls.title.setValue('');
      vi.advanceTimersByTime(300);
      expect(emitted).toHaveLength(1);
      expect(emitted[0]).not.toHaveProperty('title');
    });
  });

  describe('combined filters', () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    it('combines all active filters in a single emitted query', () => {
      component.filterForm.controls.liveOnly.setValue(true);
      component.filterForm.controls.sport.setValue('Wrestling');
      component.filterForm.controls.title.setValue('Championship');
      vi.advanceTimersByTime(300);

      const last = emitted[emitted.length - 1];
      expect(last).toEqual({ status: 'live', sport: 'Wrestling', title: 'Championship' });
    });

    it('emits immediately when sport changes while title debounce is pending', () => {
      component.filterForm.controls.title.setValue('swim'); // debounce pending
      component.filterForm.controls.sport.setValue('Basketball'); // emits immediately

      // Sport change fires immediately; title hasn't debounced yet so it's absent
      expect(emitted).toHaveLength(1);
      expect(emitted[0]).toEqual({ sport: 'Basketball' });

      vi.advanceTimersByTime(300); // title debounce fires → second emission with both
      expect(emitted).toHaveLength(2);
      expect(emitted[1]).toEqual({ sport: 'Basketball', title: 'swim' });
    });
  });

  describe('no initial emit', () => {
    it('does not emit on component init (seed emission is skipped)', () => {
      // emitted is set up after detectChanges, so any seed would already have fired.
      // No further emission should occur without user interaction.
      expect(emitted).toHaveLength(0);
    });
  });
});
