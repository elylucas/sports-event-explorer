import * as fs from 'fs';
import * as path from 'path';
import { Injectable, OnModuleInit } from '@nestjs/common';
import {
  Event,
  EventQuery,
  LiveStat,
  MergedEvent,
  PaginatedEventsResponse,
} from '@sports-event-explorer/shared-models';

// NOTE: Real upstream HTTP services
// - Replace fs.readFileSync calls with parallel HttpService requests via Promise.all
// - Cache live stats with a short TTL (~30s) since they update frequently
// - Degrade gracefully: if the live stats service is down, return events without liveStats

@Injectable()
export class EventsService implements OnModuleInit {
  private events: Event[] = [];
  private liveStatsMap = new Map<string, LiveStat>();

  onModuleInit() {
    // ASSETS_DIR allows E2E/integration tests to point at the source assets
    // without needing a compiled build. In production the webpack output ensures
    // assets are co-located with the bundle so the __dirname fallback is correct.
    const assetsDir = process.env['ASSETS_DIR'] ?? path.join(__dirname, 'assets');
    const eventsPath = path.join(assetsDir, 'events.json');
    const statsPath = path.join(assetsDir, 'live-stats.json');

    this.events = JSON.parse(fs.readFileSync(eventsPath, 'utf-8'));

    const stats: LiveStat[] = JSON.parse(fs.readFileSync(statsPath, 'utf-8'));
    this.liveStatsMap = new Map(stats.map((s) => [s.eventId, s]));
  }

  getAllMerged(): MergedEvent[] {
    return this.events.map((e) => this.merge(e));
  }

  findAll(query: EventQuery): PaginatedEventsResponse {
    const page = Math.max(1, Number(query.page) || 1);
    const pageSize = Math.max(1, Number(query.pageSize) || 20);

    let filtered = this.getAllMerged();

    if (query.status) {
      filtered = filtered.filter(
        (e) => e.status.toLowerCase() === query.status!.toLowerCase()
      );
    }

    if (query.sport) {
      filtered = filtered.filter(
        (e) => e.sport.toLowerCase() === query.sport!.toLowerCase()
      );
    }

    if (query.title) {
      filtered = filtered.filter((e) =>
        e.title.toLowerCase().includes(query.title!.toLowerCase())
      );
    }

    const total = filtered.length;
    const totalPages = Math.ceil(total / pageSize);
    const data = filtered.slice((page - 1) * pageSize, page * pageSize);

    return { data, meta: { total, page, pageSize, totalPages } };
  }

  findOne(id: string): MergedEvent | undefined {
    return this.getAllMerged().find((e) => e.id === id);
  }

  getSports(): string[] {
    return [...new Set(this.events.map((e) => e.sport))].sort();
  }

  private merge(event: Event): MergedEvent {
    if (event.status !== 'live') {
      return { ...event };
    }

    const stat = this.liveStatsMap.get(event.id);
    if (!stat) {
      return { ...event };
    }

    const { eventId: _eventId, ...liveStats } = stat;
    return { ...event, liveStats };
  }
}
