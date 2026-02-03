import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, shareReplay } from 'rxjs';
import { WorkOrdersPayload } from '../models/documents';

@Injectable({ providedIn: 'root' })
export class WorkOrdersService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = 'http://localhost:3001/api/work-orders';
  private readonly fallbackUrl = 'data/work-orders.json';
  private readonly data$ = this.http.get<WorkOrdersPayload>(this.apiUrl).pipe(
    catchError(() => this.http.get<WorkOrdersPayload>(this.fallbackUrl)),
    shareReplay(1)
  );

  constructor() {}

  load(): Observable<WorkOrdersPayload> {
    return this.data$;
  }

  save(payload: WorkOrdersPayload): Observable<WorkOrdersPayload> {
    return this.http.put<WorkOrdersPayload>(this.apiUrl, payload);
  }
}
