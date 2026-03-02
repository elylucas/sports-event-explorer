# Sports Event Explorer

A full-stack sports event browser built as a take-home exercise. Angular 21 frontend with an NgRx Signal Store, NestJS 11 backend, and an Nx monorepo.

---

## 1. Getting Started

**Prerequisites:** Node 20+, npm 10+

```bash
# Clone the repository
git clone https://github.com/elylucas/sports-event-explorer.git
cd sports-event-explorer

# Install dependencies
npm install

# Start both apps concurrently (API on :3000, client on :4200)
npm run dev
```

Open [http://localhost:4200](http://localhost:4200). The client proxies requests to `/api/*` to the server.

### Other useful commands

```bash
# Run all unit tests (server + client)
npm test

# Run server E2E tests (requires server running)
npm run test:e2e

# Run client Cypress E2E tests (starts dev server automatically, no backend needed)
npm run test:e2e:client

# Open Cypress interactively
npm run test:e2e:client:headed

# Build both apps for production
npm run build
```

## 2. Assumptions

Things not explicit in the PRD that required a decision:

| Topic                   | Decision                                                                                                                                             |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Pagination defaults** | `page=1`, `pageSize=20` when params are absent                                                                                                       |
| **Filter combination**  | All active filters are AND-combined (status AND sport AND title substring)                                                                           |
| **Title search**        | Case-insensitive substring match; 300ms debounce on the frontend when typing in the search box                                                       |
| **Sport match**         | Exact case-insensitive equality (not substring), consistent with the dropdown UX                                                                     |
| **Sports list source**  | `GET /api/sports` derives its list from the event catalog rather than a separate static list, so it always reflects what actually exists in the data |
| **Sorting** | `GET /api/events` is sorted by start time descending |
| **Live stats ownership** | Only events with `status === 'live'` are merged with live stats; events with no matching stat entry get no `liveStats` field rather than an empty object |
| **Error handling** | `GET /api/events/:id` returns 404 via NestJS `NotFoundException`; other errors propagate as 500 |
| **Authentication** | Not implemented for exercise |
| **Observability, Monitoring, Logging** | Not implemented for exercise |
| **Rate Limiting** | Not implemented for exercise |
| **Caching** | Not implemented for exercise |

## 3. API Design

All endpoints are prefixed with `/api` (configured in `server/src/main.ts` via `app.setGlobalPrefix('api')`).

### `GET /api/events`

Returns a paginated, filtered list of merged events sorted by start time.

**Query parameters:**

| Param      | Type                            | Default | Description                                |
| ---------- | ------------------------------- | ------- | ------------------------------------------ |
| `status`   | `upcoming \| live \| completed` | —       | Filter by event status                     |
| `sport`    | `string`                        | —       | Case-insensitive exact match on sport name |
| `title`    | `string`                        | —       | Case-insensitive substring match on title  |
| `page`     | `number`                        | `1`     | 1-based page number                        |
| `pageSize` | `number`                        | `20`    | Results per page                           |

**Response shape:**

```json
{
  "data": [
    {
      "id": "abc123",
      "title": "NBA Finals Game 7",
      "sport": "Basketball",
      "league": "NBA",
      "status": "live",
      "startTime": "2026-03-01T19:00:00.000Z",
      "liveStats": {
        "viewerCount": 4171,
        "peakViewerCount": 5000,
        "streamHealth": "excellent",
        "lastUpdated": "2026-03-01T19:30:00.000Z"
      }
    }
  ],
  "meta": {
    "total": 42,
    "page": 1,
    "pageSize": 20,
    "totalPages": 3
  }
}
```

`liveStats` is only present on events where `status === "live"` and a matching live-stat record exists.

### `GET /api/events/:id`

Returns a single `MergedEvent` by ID, or 404 if not found.

### `GET /api/sports`

Returns a sorted, deduplicated list of all sport names that appear in the event catalog.

```json
{ "sports": ["Basketball", "Football", "Soccer", "Wrestling"] }
```

### Types

The types are defined in "libs/shared-models/src/lib/event.types.ts".

```ts
interface PaginatedEventsResponse {
  data: MergedEvent[];
  meta: {
    total: number;
    page: number;
    pageSize: number;
    totalPages: number;
  };
}

interface Event {
  id: string;
  title: string;
  sport: string;
  league: string;
  status: EventStatus;
  startTime: string;
  liveStats?: LiveStats;
}

interface LiveStat {
  viewerCount: number;
  peakViewerCount: number;
  streamHealth: StreamHealth;
  lastUpdated: string;
}

type EventStatus = 'upcoming' | 'live' | 'completed';
type StreamHealth = 'excellent' | 'good' | 'fair' | 'poor';
```

---

## 4. Data Loading and Merging

### Current approach

`EventsService` implements NestJS `OnModuleInit`. On startup it synchronously reads two JSON files:

- `events.json` — the event catalog (`Event[]`)
- `live-stats.json` — current live statistics (`LiveStat[]`)

Live stats are indexed into a `Map<eventId, LiveStat>` for O(1) lookup during merge. The `merge()` method strips the redundant `eventId` field from `LiveStat` before attaching it as `liveStats` on the event, this keeps the response shape clean and avoids the client receiving a field it already has from the parent object.

```
EventsService
  events: Event[]            ← loaded once at startup
  liveStatsMap: Map<id, LiveStat>   ← indexed for fast lookup
  sports: string[] ← derived from searching the events list for distinct sports
  findAll(query) → filter events → merge each → paginate → return
```

### What changes for real HTTP upstreams

| Concern                  | Current                      | Production                                                                                                                       |
| ------------------------ | ---------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| **Data source**          | `fs.readFileSync` at startup | Parallel `HttpService` calls via `Promise.all` in `OnModuleInit` or a refresh job                                                |
| **Live stats freshness** | Loaded once; never refreshed | Short TTL cache (~30s), live stats change frequently; event catalog is more stable                                              |
| **Resilience**           | N/A                          | Graceful degradation: if the live stats service is down, return events without `liveStats` rather than failing the whole request |
| **Scale**                | In-process array             | Database query with indexed filter columns                                                                                       |

## 5. Backend Decisions

### Module structure

`EventsModule` is a standard NestJS feature module with a controller and a service. It is imported into `AppModule`. `EventsController` owns all
"api/events" routes, and `SportsController` owns the "api/sports" route.

### Filtering implementation

Filters are applied sequentially in memory using `Array.filter`. Given the small dataset size this is fine. The order — status → sport → title — is intentional: status and sport are exact-match filters that eliminate the most records cheaply before the substring scan.

### Validation and error handling

Query params are mapped through a `GetEventsQueryDto` class decorated with `class-validator`. Invalid param types are rejected with a `400` before reaching the service. `findOne` throws NestJS `NotFoundException` (→ 404) when an event ID is not found.

### Shared types

All shared interfaces (`Event`, `LiveStat`, `MergedEvent`, `EventQuery`, `PaginatedEventsResponse`, `EventStatus`, `StreamHealth`) live in `libs/shared-models`. TypeScript path aliases ensure both the NestJS server and Angular client import from `@sports-event-explorer/shared-models`, a single source of truth that eliminates any type drift between the two apps.

---

## 6. Frontend Decisions and Trade-offs

### Component architecture

The filter bar is the core of this exercise. Rather than one monolithic page component, the UI is layered:

```
EventsPageComponent          ← smart: owns the NgRx Signal Store
  └── FilterBarComponent     ← owns form state + debounce, emits EventQuery
        ├── ToggleComponent       ← CVA, "Live only"
        ├── SportDropdownComponent ← CVA, combobox with keyboard nav
        └── SearchInputComponent  ← CVA, debounced text
  └── EventListComponent     ← presentational: renders cards or loading/empty state
        └── EventCardComponent   ← presentational: single event display
  └── PaginatorComponent     ← presentational: prev/next with boundary guards
```

`FilterBarComponent` sits between the dumb leaf controls and the smart page. It owns the `FormGroup` and the debounce logic, and emits a single `EventQuery` output, so `EventsPageComponent` never needs to know about form internals.

This was a deliberate architectural choice discussed during implementation. A pure React-style "presentational component" approach (passing every value and callback as an input) would have moved the `FormGroup` and `debounceTime` subscription up into `EventsPageComponent`, making it harder to test in isolation and coupling the page to the form's internal timing. Keeping `FilterBarComponent` as the owner of that logic is idiomatic Angular.

### State management (NgRx Signal Store)

State lives in a single `EventsStore` built with `@ngrx/signals`. It is registered `providedIn: 'root'` so there is one instance for the entire app.

**State shape:**

```ts
type EventsState = {
  events: MergedEvent[];   // current page of results
  sports: string[];        // dropdown options
  meta: { total, page, pageSize, totalPages };
  currentQuery: EventQuery; // last-executed query, used by refresh()
  loading: boolean;
  error: string | null;
};
```

**Methods:**

| Method | Description |
|---|---|
| `loadEvents(query)` | Fetches a filtered, paginated event list; replaces `events`, `meta`, and `currentQuery` |
| `loadSports()` | Fetches the sports list once on init |
| `refresh()` | Re-runs `loadEvents` with the stored `currentQuery` (useful after mutations) |

Both `loadEvents` and `loadSports` are built with `rxMethod` from `@ngrx/signals/rxjs-interop`, which bridges RxJS observables into the signal-based store. `switchMap` inside `loadEvents` automatically cancels any in-flight HTTP request when a new query arrives — so rapid filter changes never produce out-of-order results. Errors are caught with `catchError`, written to `state.error`, and the stream returns `EMPTY` to stay alive for future calls.

`EventsPageComponent` is the only consumer of the store — it injects it directly and passes slices down as inputs to its child components. No child component touches the store.

### CVA (ControlValueAccessor) for leaf controls

Toggle, SearchInput, and SportDropdown all implement Angular's `ControlValueAccessor` interface. This lets them participate in Angular's reactive forms API (`formControlName` binding, `disable()`/`enable()`, touched/untouched state) without the parent form needing to know their internal rendering details.

### Accessibility

- Sport dropdown: full combobox ARIA pattern (`role="combobox"`, `aria-expanded`, `aria-haspopup="listbox"`, `role="listbox"`, `role="option"`, `aria-selected`)
- Keyboard navigation: Arrow keys move `activeIndex`; Enter selects; Escape closes and returns focus to trigger
- Paginator: wrapped in `<nav aria-label="Pagination">` with `aria-label` on each button; `aria-live="polite"` on the page indicator
- Event list: skeleton loading rows use `aria-live="polite"` and `aria-label="Loading events"`

### What was prioritized vs. skipped

**Prioritized:**

- Correctness of filter combination and pagination logic
- Component isolation and testability (102 unit tests, 20+ Cypress E2E tests)
- Accessibility throughout the filter bar
- Type safety via shared models lib
- Clean architectural separation (smart page / form owner / presentational leaf)

**Skipped (out of scope for this exercise):**

- Real-time live stat updates via WebSocket or polling
- Authentication / authorization
- Advanced pagination UI (page number input, jump-to-page)
- Optimistic UI updates
- Server-sent events for live score changes
- Virtualized list rendering for very large result sets

**With another 2 hours I would add:**

- Dark mode
- A `ReplaySubject`-backed cache in `EventsApiService` so navigating back to the page doesn't re-fetch
- Integration tests that mount the full Angular module (rather than `NO_ERRORS_SCHEMA`) to catch template binding mistakes the unit tests miss
- A CI workflow (GitHub Actions) running `npm test` + `npm run test:e2e:client` on every PR

To make it more production ready I would add:

- Monitoring and Logging
- Rate Limiting on the API
- Authentication
- Better error monitoring

---

## 7. AI Tools

Claude (claude-sonnet-4-6 via Claude Code) was used throughout this exercise as a pair-programming assistant.

**How it was used:**

- Helped build out a plan of action based on the PRD and interviewing me and saved those as stories in the "docs/stories" directory
- I created the initial applications (NX setup, Angular, and NestJS apps), as I find AI isn't well suited for project scaffolding
- Each story was tasked to the agent one at a time, with me reviewing and interjecting thoughts and questions throughout
- Agent wrote 100% of the tests
- Agent converted some tests suites from jest to vitest, because jest
- Reasoning through architecture choices, the FilterBarComponent ownership question, the CVA pattern, the `combineLatest` vs. `merge+map` stale-state bug
- Most CSS was generated by AI
- Educated me about some modern Angular topics
- Helped sort out some of the tricky RxJS logic
- Helped put this readme together based on chat and commit history

**Where I guided or corrected it:**

- The AI's initial instinct was to pass all filter state as inputs to `FilterBarComponent` (a React-style presentational pattern). I asked it to reconsider and we discussed why that approach doesn't map as naturally to Angular's reactive forms model.
- The stale-form-state bug was caught through manual browser testing, not by the AI. I described the symptom (toggle on showed all events; toggle off showed live events) and the AI correctly diagnosed the root cause and proposed the `combineLatest` fix.
- Test structure choices, e.g., using `vi.useFakeTimers()` / `vi.advanceTimersByTime()` instead of `fakeAsync`/`tick`, came from knowing the project's Vitest setup lacks `zone-testing.js`.
- I hopped in more on the Angular component design decisions and did the component layout by hand (ie: deciding the component boundaries for the FilterBar).
- All architectural decisions were mine; the AI accelerated execution, not design.
