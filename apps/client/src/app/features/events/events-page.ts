import {
  ChangeDetectionStrategy,
  Component,
  inject,
  OnDestroy,
  OnInit,
} from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { DatePipe } from '@angular/common';
import { Subject, combineLatest, merge, of } from 'rxjs';
import { debounceTime, map, skip, startWith, takeUntil } from 'rxjs/operators';
import { EventQuery } from '@sports-event-explorer/shared-models';
import { EventsStore } from '../../store/events.store';
import { ToggleComponent } from '../../components/toggle/toggle';
import { SearchInputComponent } from '../../components/search-input/search-input';
import { SportDropdownComponent } from '../../components/sport-dropdown/sport-dropdown';

@Component({
  selector: 'app-events-page',
  templateUrl: './events-page.html',
  styleUrl: './events-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    ToggleComponent,
    SearchInputComponent,
    SportDropdownComponent,
    DatePipe,
  ],
})
export class EventsPageComponent implements OnInit, OnDestroy {
  readonly store = inject(EventsStore);

  readonly filterForm = new FormGroup({
    liveOnly: new FormControl<boolean>(false, { nonNullable: true }),
    title: new FormControl<string>('', { nonNullable: true }),
    sport: new FormControl<string | null>(null),
  });

  private readonly destroy$ = new Subject<void>();

  ngOnInit(): void {
    this.store.loadSports();
    this.store.loadEvents({});

    const { liveOnly, title, sport } = this.filterForm.controls;

    // combineLatest so each stream's emitted value feeds the map directly —
    // avoids reading formGroup.value in the callback, which can lag one tick
    // behind the control update when OnPush defers reconciliation.
    combineLatest([
      liveOnly.valueChanges.pipe(startWith(liveOnly.value)),
      sport.valueChanges.pipe(startWith(sport.value)),
      // Title debounced; use of() for the immediate seed so the debounce
      // doesn't delay the very first combineLatest emission.
      merge(of(title.value), title.valueChanges.pipe(debounceTime(300))),
    ])
      .pipe(
        skip(1), // skip seed emission — loadEvents({}) already called above
        map(([liveOnlyVal, sportVal, titleVal]) => {
          const query: EventQuery = {};
          if (liveOnlyVal) query.status = 'live';
          if (titleVal) query.title = titleVal;
          if (sportVal) query.sport = sportVal;
          return query;
        }),
        takeUntil(this.destroy$)
      )
      .subscribe((query) => this.onFiltersChanged(query));
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  onFiltersChanged(query: EventQuery): void {
    this.store.loadEvents({ ...query, page: 1 });
  }

  onPageChanged(page: number): void {
    this.store.loadEvents({ ...this.store.currentQuery(), page });
  }


}
