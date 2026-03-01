import { inject } from '@angular/core';
import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { EMPTY, pipe } from 'rxjs';
import { catchError, switchMap, tap } from 'rxjs/operators';
import {
  EventQuery,
  MergedEvent,
  PaginatedEventsResponse,
} from '@sports-event-explorer/shared-models';
import { EventsApiService } from '../services/events-api.service';

type EventsState = {
  events: MergedEvent[];
  sports: string[];
  meta: PaginatedEventsResponse['meta'];
  currentQuery: EventQuery;
  loading: boolean;
  error: string | null;
};

const initialState: EventsState = {
  events: [],
  sports: [],
  meta: { total: 0, page: 1, pageSize: 20, totalPages: 0 },
  currentQuery: {},
  loading: false,
  error: null,
};

export const EventsStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withMethods((store, api = inject(EventsApiService)) => {
    const loadEvents = rxMethod<EventQuery>(
      pipe(
        tap(() => patchState(store, { loading: true, error: null })),
        switchMap((query) =>
          api.getEvents(query).pipe(
            tap((response) =>
              patchState(store, {
                events: response.data,
                meta: response.meta,
                currentQuery: query,
                loading: false,
              })
            ),
            catchError((err: unknown) => {
              patchState(store, {
                loading: false,
                error:
                  err instanceof Error ? err.message : 'Failed to load events',
              });
              return EMPTY;
            })
          )
        )
      )
    );

    const loadSports = rxMethod<void>(
      pipe(
        switchMap(() =>
          api.getSports().pipe(
            tap(({ sports }) => patchState(store, { sports })),
            catchError((err: unknown) => {
              patchState(store, {
                error:
                  err instanceof Error ? err.message : 'Failed to load sports',
              });
              return EMPTY;
            })
          )
        )
      )
    );

    return {
      loadEvents,
      loadSports,
      refresh() {
        loadEvents(store.currentQuery());
      },
    };
  })
);
