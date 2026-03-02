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

@Injectable()
export class EventsService implements OnModuleInit {
  private events: Event[] = [];
  private liveStatsMap = new Map<string, LiveStat>();
  private sports: string[] = [];

  onModuleInit() {
    const assetsDir =
      process.env['ASSETS_DIR'] ?? path.join(__dirname, 'assets');
    const eventsPath = path.join(assetsDir, 'events.json');
    const statsPath = path.join(assetsDir, 'live-stats.json');

    const events: Event[] = JSON.parse(fs.readFileSync(eventsPath, 'utf-8'));
    events.sort(this.sortEventsByStartTime);

    this.events = events;
    this.sports = [...new Set(events.map((e) => e.sport))].sort();

    const stats: LiveStat[] = JSON.parse(fs.readFileSync(statsPath, 'utf-8'));
    this.liveStatsMap = new Map(stats.map((s) => [s.eventId, s]));
  }

  findAll(query: EventQuery): PaginatedEventsResponse {
    const page = Math.max(1, Number(query.page) || 1);
    const pageSize = Math.max(1, Number(query.pageSize) || 20);

    let filtered = this.getAllMerged();

    if (query.status) {
      filtered = filtered.filter(
        (e) => e.status.toLowerCase() === query.status!.toLowerCase(),
      );
    }

    if (query.sport) {
      filtered = filtered.filter(
        (e) => e.sport.toLowerCase() === query.sport!.toLowerCase(),
      );
    }

    if (query.title) {
      filtered = filtered.filter((e) =>
        e.title.toLowerCase().includes(query.title!.toLowerCase()),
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
    return this.sports;
  }

  private sortEventsByStartTime(a: Event, b: Event): number {
    return new Date(b.startTime).getTime() - new Date(a.startTime).getTime();
  }

  private getAllMerged(): MergedEvent[] {
    return this.events.map((e) => this.merge(e));
  }

  private merge(event: Event): MergedEvent {
    if (event.status !== 'live') {
      return event;
    }

    const stat = this.liveStatsMap.get(event.id);
    if (!stat) {
      return event;
    }

    const { eventId: _eventId, ...liveStats } = stat;
    return { ...event, liveStats };
  }
}
