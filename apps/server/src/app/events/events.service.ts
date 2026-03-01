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
    const eventsPath = path.join(__dirname, 'assets', 'events.json');
    const statsPath = path.join(__dirname, 'assets', 'live-stats.json');

    this.events = JSON.parse(fs.readFileSync(eventsPath, 'utf-8'));

    const stats: LiveStat[] = JSON.parse(fs.readFileSync(statsPath, 'utf-8'));
    this.liveStatsMap = new Map(stats.map((s) => [s.eventId, s]));
  }

  getAllMerged(): MergedEvent[] {
    return this.events.map((e) => this.merge(e));
  }

  findAll(_query: EventQuery): PaginatedEventsResponse {
    return { data: [], meta: { total: 0, page: 1, pageSize: 20, totalPages: 0 } };
  }

  findOne(_id: string): MergedEvent | undefined {
    return undefined;
  }

  getSports(): string[] {
    return [];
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
