import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';
import { of, Subject } from 'rxjs';
import { PatientTrackingComponent } from './patient-tracking.component';
import { QueueSocketService, TokensService } from '@medical-proj/shared-data-access';

describe('PatientTrackingComponent', () => {
  let fixture: ComponentFixture<PatientTrackingComponent>;
  let component: PatientTrackingComponent;
  let socketService: Partial<QueueSocketService>;

  beforeEach(async () => {
    socketService = {
      joinSession: jest.fn(),
      leaveSession: jest.fn(),
      onTokenServing$: new Subject<unknown>(),
      onTokenCompleted$: new Subject<unknown>(),
      onStateUpdated$: new Subject<unknown>(),
      onReconnected$: new Subject<void>(),
    };

    await TestBed.configureTestingModule({
      imports: [HttpClientTestingModule, RouterTestingModule, PatientTrackingComponent],
      providers: [
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: { paramMap: convertToParamMap({ trackingCode: 'trk-live-14' }) },
          },
        },
        {
          provide: TokensService,
          useValue: {
            trackToken: () =>
              of({
                success: true,
                data: {
                  token: {
                    id: 'tok-14',
                    tokenNumber: 14,
                    status: 'BOOKED',
                  },
                  queueState: {
                    currentServingTokenNumber: 12,
                    tokensAhead: 2,
                    estimatedWaitRange: '10–15 mins',
                  },
                  doctor: {
                    roomNumber: 'Room 1A',
                    user: { name: 'Dr. Sarah Jenkins' },
                  },
                  clinic: {
                    name: 'City Care Clinic',
                    address: 'Indiranagar, Bengaluru',
                  },
                  session: {
                    id: 'sess-live-1',
                  },
                },
              }),
            cancelToken: () => of({ success: true }),
          },
        },
        {
          provide: QueueSocketService,
          useValue: socketService,
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(PatientTrackingComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should hydrate from backend payload and join socket session room', () => {
    expect(component.tokenNumber()).toBe(14);
    expect(component.servingToken()).toBe(12);
    expect(component.doctorName()).toBe('Dr. Sarah Jenkins');
    expect(component.clinicName()).toBe('City Care Clinic');
    expect(socketService.joinSession).toHaveBeenCalledWith('sess-live-1');
  });

  it('should show amber alert card when tokensAhead is 2', () => {
    expect(component.isAmberAlert()).toBe(true);
    const alertCard = fixture.nativeElement.querySelector('.amber-alert-card');
    expect(alertCard).toBeTruthy();
    expect(alertCard.textContent).toContain('Your Turn is Approaching!');
  });

  it('should switch status to SERVING when onTokenServing$ matches tokenNumber', () => {
    (socketService.onTokenServing$ as Subject<unknown>).next({
      tokenNumber: 14,
      status: 'SERVING',
    });
    fixture.detectChanges();

    expect(component.status()).toBe('SERVING');
  });

  it('should decrement tokensAhead when onTokenCompleted$ emits', () => {
    component.tokensAhead.set(5);
    (socketService.onTokenCompleted$ as Subject<unknown>).next({});
    fixture.detectChanges();

    expect(component.tokensAhead()).toBe(4);
  });
});
