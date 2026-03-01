import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  input,
  OnInit,
  output,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { combineLatest, merge, of } from 'rxjs';
import { debounceTime, map, skip, startWith } from 'rxjs/operators';
import { EventQuery } from '@sports-event-explorer/shared-models';
import { ToggleComponent } from '../toggle/toggle';
import { SearchInputComponent } from '../search-input/search-input';
import { SportDropdownComponent } from '../sport-dropdown/sport-dropdown';

@Component({
  selector: 'app-filter-bar',
  templateUrl: './filter-bar.html',
  styleUrl: './filter-bar.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, ToggleComponent, SearchInputComponent, SportDropdownComponent],
})
export class FilterBarComponent implements OnInit {
  readonly sports = input<string[]>([]);
  readonly filtersChanged = output<EventQuery>();

  readonly filterForm = new FormGroup({
    liveOnly: new FormControl<boolean>(false, { nonNullable: true }),
    title: new FormControl<string>('', { nonNullable: true }),
    sport: new FormControl<string | null>(null),
  });

  private readonly destroyRef = inject(DestroyRef);

  ngOnInit(): void {
    const { liveOnly, title, sport } = this.filterForm.controls;

    combineLatest([
      liveOnly.valueChanges.pipe(startWith(liveOnly.value)),
      sport.valueChanges.pipe(startWith(sport.value)),
      // Seed title immediately so combineLatest can emit its first (skipped) value
      // without waiting for the 300ms debounce.
      merge(of(title.value), title.valueChanges.pipe(debounceTime(300))),
    ])
      .pipe(
        skip(1), // skip the seed emission — no query should fire until the user acts
        map(([liveOnlyVal, sportVal, titleVal]) => {
          const query: EventQuery = {};
          if (liveOnlyVal) query.status = 'live';
          if (titleVal) query.title = titleVal;
          if (sportVal) query.sport = sportVal;
          return query;
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((query) => this.filtersChanged.emit(query));
  }
}
