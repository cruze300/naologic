import { ChangeDetectorRef, Component, ElementRef, OnInit, ViewChild, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators, FormControl } from '@angular/forms';
import { NgSelectModule } from '@ng-select/ng-select';
import { NgbDatepickerModule, NgbDateStruct, NgbDropdownModule } from '@ng-bootstrap/ng-bootstrap';
import { WorkOrdersService } from './services/work-orders.service';
import {
  WorkCenterDocument,
  WorkOrderDocument,
  WorkOrderStatus,
} from './models/documents';
import {
  addDays,
  addMonths,
  addWeeks,
  diffInDays,
  endOfMonth,
  formatDay,
  formatMonth,
  formatWeekRange,
  startOfDay,
  startOfMonth,
  startOfWeek,
  toDate,
  toIsoDate,
} from './utils/date-utils';
import { combineLatest, startWith } from 'rxjs';

type ZoomLevel = 'Day' | 'Week' | 'Month';

interface HeaderSegment {
  label: string;
  width: number;
  date: Date;
}

interface WorkOrderView {
  order: WorkOrderDocument;
  left: number;
  width: number;
  top: number;
}

@Component({
  selector: 'app-root',
  imports: [
    CommonModule,
    ReactiveFormsModule,
    NgSelectModule,
    NgbDatepickerModule,
    NgbDropdownModule,
  ],
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App implements OnInit {
  @ViewChild('timelineScroll', { static: true }) timelineScroll?: ElementRef<HTMLDivElement>;

  zoomLevels: ZoomLevel[] = ['Day', 'Week', 'Month'];
  zoomControl = new FormControl<ZoomLevel>('Month', { nonNullable: true });

  workCenters: WorkCenterDocument[] = [];
  workOrders: WorkOrderDocument[] = [];
  visibleOrdersByCenter: Record<string, WorkOrderView[]> = {};
  rowHeightsByCenter: Record<string, number> = {};
  hoveredCenterId: string | null = null;

  headerSegments: HeaderSegment[] = [];
  timelineStart = startOfDay(new Date());
  timelineEnd = startOfDay(new Date());
  pxPerDay = 44;
  gridWidth = 0;
  todayOffset = 0;

  panelOpen = false;
  panelMode: 'create' | 'edit' = 'create';
  activeWorkCenterId: string | null = null;
  editingOrderId: string | null = null;
  dateError: string | null = null;

  readonly statusOptions: { label: string; value: WorkOrderStatus; className: string }[] = [
    { label: 'Open', value: 'open', className: 'status-open' },
    { label: 'In Progress', value: 'in-progress', className: 'status-in-progress' },
    { label: 'Complete', value: 'complete', className: 'status-complete' },
    { label: 'Blocked', value: 'blocked', className: 'status-blocked' },
  ];

  private readonly fb = inject(FormBuilder);
  private readonly service = inject(WorkOrdersService);
  private readonly cdr = inject(ChangeDetectorRef);

  form = this.fb.group({
    name: ['', Validators.required],
    status: ['open' as WorkOrderStatus, Validators.required],
    startDate: [this.toNgbDate(startOfDay(new Date())), Validators.required],
    endDate: [this.toNgbDate(addDays(startOfDay(new Date()), 7)), Validators.required],
  });

  constructor() {}

  ngOnInit(): void {
    const zoom$ = this.zoomControl.valueChanges.pipe(startWith(this.zoomControl.value));
    combineLatest([this.service.load(), zoom$]).subscribe(([payload]) => {
      this.workCenters = payload.workCenters;
      this.workOrders = payload.workOrders;
      this.updateTimeline();
      this.cdr.detectChanges();
    });
  }

  trackCenter = (_: number, center: WorkCenterDocument) => center.docId;
  trackOrder = (_: number, view: WorkOrderView) => view.order.docId;
  isMonthZoom = () => this.zoomControl.value === 'Month';

  openCreatePanel(centerId: string, date: Date): void {
    this.panelMode = 'create';
    this.activeWorkCenterId = centerId;
    this.editingOrderId = null;
    const start = startOfDay(date);
    const end = addDays(start, 7);
    this.form.reset({
      name: '',
      status: 'open',
      startDate: this.toNgbDate(start),
      endDate: this.toNgbDate(end),
    });
    this.clearErrors();
    this.panelOpen = true;
  }

  openEditPanel(order: WorkOrderDocument): void {
    this.panelMode = 'edit';
    this.activeWorkCenterId = order.data.workCenterId;
    this.editingOrderId = order.docId;
    this.form.reset({
      name: order.data.name,
      status: order.data.status,
      startDate: this.toNgbDate(toDate(order.data.startDate)),
      endDate: this.toNgbDate(toDate(order.data.endDate)),
    });
    this.clearErrors();
    this.panelOpen = true;
  }

  setHoverCenter(centerId: string | null): void {
    this.hoveredCenterId = centerId;
  }

  closePanel(): void {
    this.panelOpen = false;
    this.clearErrors();
  }

  deleteOrder(order: WorkOrderDocument): void {
    this.workOrders = this.workOrders.filter((item) => item.docId !== order.docId);
    this.updateTimeline();
    this.persistWorkOrders();
  }

  saveOrder(): void {
    this.clearErrors();
    if (this.form.invalid || !this.activeWorkCenterId) {
      this.form.markAllAsTouched();
      return;
    }

    const startStruct = this.form.value.startDate as NgbDateStruct;
    const endStruct = this.form.value.endDate as NgbDateStruct;
    const start = this.fromNgbDate(startStruct);
    const end = this.fromNgbDate(endStruct);
    if (end < start) {
      this.dateError = 'End date must be after start date.';
      return;
    }

    const payload = {
      name: this.form.value.name as string,
      status: this.form.value.status as WorkOrderStatus,
      startDate: toIsoDate(start),
      endDate: toIsoDate(end),
      workCenterId: this.activeWorkCenterId,
    };

    if (this.panelMode === 'create') {
      const id = `wo-${this.activeWorkCenterId}-${Date.now()}`;
      this.workOrders = [
        ...this.workOrders,
        { docId: id, docType: 'workOrder', data: payload },
      ];
    } else if (this.editingOrderId) {
      this.workOrders = this.workOrders.map((order) =>
        order.docId === this.editingOrderId ? { ...order, data: payload } : order
      );
    }

    this.updateTimeline();
    this.persistWorkOrders();
    this.closePanel();
  }

  onGridClick(event: MouseEvent, centerId: string): void {
    const container = this.timelineScroll?.nativeElement;
    const target = event.currentTarget as HTMLElement;
    if (!container || !target) {
      return;
    }
    const rect = target.getBoundingClientRect();
    const scrollLeft = container.scrollLeft;
    const x = event.clientX - rect.left + scrollLeft;
    const dayIndex = Math.max(0, Math.floor(x / this.pxPerDay));
    const clickDate = addDays(this.timelineStart, dayIndex);
    this.openCreatePanel(centerId, clickDate);
  }

  getStatusClass(order: WorkOrderDocument): string {
    const status = this.statusOptions.find((item) => item.value === order.data.status);
    return status ? status.className : 'status-open';
  }

  getBadgeLabel(order: WorkOrderDocument): string {
    const status = this.statusOptions.find((item) => item.value === order.data.status);
    return status?.label ?? 'Open';
  }

  getStatusClassByValue(value: WorkOrderStatus | null | undefined): string {
    const status = this.statusOptions.find((item) => item.value === value);
    return status ? status.className : 'status-open';
  }

  private updateTimeline(): void {
    const zoom = this.zoomControl.value;
    const today = startOfDay(new Date());
    let start = today;
    let end = today;
    let pxPerDay = 44;

    if (this.workOrders.length > 0) {
      const startDates = this.workOrders.map((order) => toDate(order.data.startDate));
      const endDates = this.workOrders.map((order) => toDate(order.data.endDate));
      const minStart = startDates.reduce((min, value) => (value < min ? value : min), startDates[0]);
      const maxEnd = endDates.reduce((max, value) => (value > max ? value : max), endDates[0]);

      if (zoom === 'Day') {
        start = startOfDay(minStart);
        end = startOfDay(maxEnd);
        pxPerDay = 44;
      } else if (zoom === 'Week') {
        start = startOfWeek(minStart);
        end = addDays(startOfWeek(maxEnd), 6);
        pxPerDay = 16;
      } else {
        start = startOfMonth(minStart);
        end = endOfMonth(maxEnd);
        pxPerDay = 6.5;
      }
    } else {
      if (zoom === 'Day') {
        start = addDays(today, -14);
        end = addDays(today, 14);
        pxPerDay = 44;
        start = startOfDay(start);
        end = startOfDay(end);
      } else if (zoom === 'Week') {
        start = startOfWeek(addWeeks(today, -8));
        end = addWeeks(today, 8);
        end = addDays(startOfWeek(end), 6);
        pxPerDay = 16;
      } else {
        start = startOfMonth(addMonths(today, -6));
        end = endOfMonth(addMonths(today, 6));
        pxPerDay = 6.5;
      }
    }

    this.timelineStart = start;
    this.timelineEnd = end;
    this.pxPerDay = pxPerDay;

    const totalDays = diffInDays(start, end) + 1;
    this.gridWidth = Math.max(600, totalDays * pxPerDay);
    this.todayOffset = diffInDays(start, today) * pxPerDay;

    this.buildHeaderSegments(zoom);
    this.buildVisibleOrders();
    this.centerOnToday();
  }

  private buildHeaderSegments(zoom: ZoomLevel): void {
    const segments: HeaderSegment[] = [];
    if (zoom === 'Day') {
      let cursor = this.timelineStart;
      while (cursor <= this.timelineEnd) {
        segments.push({
          label: formatDay(cursor),
          width: this.pxPerDay,
          date: cursor,
        });
        cursor = addDays(cursor, 1);
      }
    } else if (zoom === 'Week') {
      let cursor = startOfWeek(this.timelineStart);
      while (cursor <= this.timelineEnd) {
        segments.push({
          label: formatWeekRange(cursor),
          width: this.pxPerDay * 7,
          date: cursor,
        });
        cursor = addWeeks(cursor, 1);
      }
    } else {
      let cursor = startOfMonth(this.timelineStart);
      while (cursor <= this.timelineEnd) {
        const days = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0).getDate();
        segments.push({
          label: formatMonth(cursor),
          width: this.pxPerDay * days,
          date: cursor,
        });
        cursor = addMonths(cursor, 1);
      }
    }
    this.headerSegments = segments;
  }

  private buildVisibleOrders(): void {
    const map: Record<string, WorkOrderView[]> = {};
    const rowHeights: Record<string, number> = {};
    const baseRowHeight = 44;
    const barHeight = 38;
    const barGap = 5;
    const topPadding = 5;
    for (const center of this.workCenters) {
      map[center.docId] = [];
      rowHeights[center.docId] = baseRowHeight;
    }
    for (const order of this.workOrders) {
      const start = toDate(order.data.startDate);
      const end = toDate(order.data.endDate);
      if (end < this.timelineStart || start > this.timelineEnd) {
        continue;
      }
      const left = diffInDays(this.timelineStart, start) * this.pxPerDay;
      const width = (diffInDays(start, end) + 1) * this.pxPerDay;
      map[order.data.workCenterId] = map[order.data.workCenterId] || [];
      map[order.data.workCenterId].push({ order, left, width, top: topPadding });
    }
    for (const key of Object.keys(map)) {
      const views = map[key];
      views.sort((a, b) => a.left - b.left);
      const laneEnds: Date[] = [];
      for (const view of views) {
        const start = toDate(view.order.data.startDate);
        const end = toDate(view.order.data.endDate);
        let laneIndex = laneEnds.findIndex((lastEnd) => start.getTime() > lastEnd.getTime());
        if (laneIndex === -1) {
          laneIndex = laneEnds.length;
          laneEnds.push(end);
        } else {
          laneEnds[laneIndex] = end;
        }
        view.top = topPadding + laneIndex * (barHeight + barGap);
      }
      const laneCount = Math.max(1, laneEnds.length);
      const computedHeight =
        topPadding * 2 + barHeight + (laneCount - 1) * (barHeight + barGap);
      rowHeights[key] = Math.max(baseRowHeight, computedHeight);
      map[key] = views;
    }
    this.visibleOrdersByCenter = map;
    this.rowHeightsByCenter = rowHeights;
  }

  private toNgbDate(value: Date): NgbDateStruct {
    return { year: value.getFullYear(), month: value.getMonth() + 1, day: value.getDate() };
  }

  private fromNgbDate(value: NgbDateStruct): Date {
    return new Date(value.year, value.month - 1, value.day);
  }

  private clearErrors(): void {
    this.dateError = null;
  }

  private persistWorkOrders(): void {
    const payload = {
      workCenters: this.workCenters,
      workOrders: this.workOrders,
    };
    this.service.save(payload).subscribe({
      error: () => {
        this.dateError = 'Unable to save changes. Is the mock API running?';
      },
    });
  }

  private centerOnToday(): void {
    const container = this.timelineScroll?.nativeElement;
    if (!container) return;
    setTimeout(() => {
      const maxScroll = this.gridWidth - container.clientWidth;
      const target = Math.max(0, this.todayOffset - container.clientWidth / 2);
      container.scrollLeft = Math.min(maxScroll, target);
    });
  }
}
