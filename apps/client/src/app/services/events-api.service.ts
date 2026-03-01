import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  EventQuery,
  MergedEvent,
  PaginatedEventsResponse,
} from '@sports-event-explorer/shared-models';

@Injectable({ providedIn: 'root' })
export class EventsApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = '/api';

  getEvents(query: EventQuery = {}): Observable<PaginatedEventsResponse> {
    let params = new HttpParams();
    if (query.sport) params = params.set('sport', query.sport);
    if (query.status) params = params.set('status', query.status);
    if (query.title) params = params.set('title', query.title);
    if (query.page != null) params = params.set('page', String(query.page));
    if (query.pageSize != null)
      params = params.set('pageSize', String(query.pageSize));
    return this.http.get<PaginatedEventsResponse>(`${this.baseUrl}/events`, {
      params,
    });
  }

  getEvent(id: string): Observable<MergedEvent> {
    return this.http.get<MergedEvent>(`${this.baseUrl}/events/${id}`);
  }

  getSports(): Observable<{ sports: string[] }> {
    return this.http.get<{ sports: string[] }>(`${this.baseUrl}/sports`);
  }
}
