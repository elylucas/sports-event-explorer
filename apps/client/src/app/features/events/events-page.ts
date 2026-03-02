import {
  ChangeDetectionStrategy,
  Component,
  inject,
  OnInit,
} from '@angular/core';
import { EventQuery } from '@sports-event-explorer/shared-models';
import { EventsStore } from '../../store/events.store';
import { FilterBarComponent } from '../../components/filter-bar/filter-bar';
import { EventListComponent } from '../../components/event-list/event-list';
import { PaginatorComponent } from '../../components/paginator/paginator';

@Component({
  selector: 'app-events-page',
  templateUrl: './events-page.html',
  styleUrl: './events-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FilterBarComponent, EventListComponent, PaginatorComponent],
})
export class EventsPageComponent implements OnInit {
  readonly store = inject(EventsStore);

  ngOnInit(): void {
    this.store.loadSports();
    this.store.loadEvents({});
  }

  onFiltersChanged(query: EventQuery): void {
    this.store.loadEvents({ ...query, page: 1 });
  }

  onPageChanged(page: number): void {
    this.store.loadEvents({ ...this.store.currentQuery(), page });
  }
}
