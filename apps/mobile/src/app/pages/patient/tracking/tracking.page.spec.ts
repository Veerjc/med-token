import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { of, Subject } from 'rxjs';
import { QueueSocketService, TokensService } from '@medical-proj/shared-data-access';
import { MobilePatientTrackingPage } from './tracking.page';

describe('MobilePatientTrackingPage', () => {
  let fixture: ComponentFixture<MobilePatientTrackingPage>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MobilePatientTrackingPage],
      providers: [
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: { get: () => 'tk-mxg1-123' } } },
        },
        {
          provide: TokensService,
          useValue: {
            trackToken: () =>
              of({
                data: {
                  token: { id: 't1', tokenNumber: 9, status: 'BOOKED' },
                  queueState: {
                    currentServingTokenNumber: 7,
                    tokensAhead: 2,
                    estimatedWaitMinutes: 20,
                  },
                  doctor: { name: 'Dr. Mehta', roomNumber: 'Room 2' },
                  clinic: { name: 'City Care' },
                  session: { id: 's1' },
                },
              }),
            cancelToken: () => of({ success: true }),
          },
        },
        {
          provide: QueueSocketService,
          useValue: {
            onTokenServing$: new Subject(),
            onTokenCompleted$: new Subject(),
            onStateUpdated$: new Subject(),
            joinSession: jest.fn(),
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(MobilePatientTrackingPage);
    fixture.detectChanges();
  });

  it('should display token number and unique booking ID below it', () => {
    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('#9');
    expect(text).toContain('ID: tk-mxg1-123');
    expect(text).toContain('2 ahead');
  });

  it('should display Get Well Soon card when token is completed', () => {
    const socket = TestBed.inject(QueueSocketService) as unknown as {
      onTokenCompleted$: Subject<{ tokenId?: string; tokenNumber?: number }>;
    };
    socket.onTokenCompleted$.next({
      tokenId: 't1',
      tokenNumber: 9,
      timestamp: '2026-12-18T00:38:00.000Z',
    });
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('Get Well Soon!');
    expect(text).toContain('Consultation Completed at');
    expect(fixture.nativeElement.querySelector('med-queue-rail')).toBeNull();
    const img = fixture.nativeElement.querySelector(
      '.get-well-card__img',
    ) as HTMLImageElement | null;
    expect(img?.getAttribute('src')).toBe('/images/get-well-soon.jpg');
  });
});
