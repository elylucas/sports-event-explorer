export type EventStatus = 'upcoming' | 'live' | 'completed';
export type StreamHealth = 'excellent' | 'good' | 'fair' | 'poor';

export interface LiveStat {
  eventId: string;
  viewerCount: number;
  peakViewerCount: number;
  streamHealth: StreamHealth;
  lastUpdated: string;
}

export interface Event {
  id: string;
  title: string;
  sport: string;
  league: string;
  status: EventStatus;
  startTime: string;
}

export interface MergedEvent extends Event {
  liveStats?: Omit<LiveStat, 'eventId'>;
}

export interface EventQuery {
  sport?: string;
  status?: EventStatus;
  title?: string;
  page?: number;
  pageSize?: number;
}

export interface PaginatedEventsResponse {
  data: MergedEvent[];
  meta: {
    total: number;
    page: number;
    pageSize: number;
    totalPages: number;
  };
}
