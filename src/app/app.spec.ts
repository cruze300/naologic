import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { App } from './app';
import { WorkOrdersService } from './services/work-orders.service';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        {
          provide: WorkOrdersService,
          useValue: {
            load: () =>
              of({
                workCenters: [],
                workOrders: [],
              }),
          },
        },
      ],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('should render header', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('h1')?.textContent).toContain('Work Orders');
  });
});
