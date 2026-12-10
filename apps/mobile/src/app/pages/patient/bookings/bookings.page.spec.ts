import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { of } from 'rxjs';
import { TokensService } from '@medical-proj/shared-data-access';
import { MobilePatientBookingsPage } from './bookings.page';

describe('MobilePatientBookingsPage', () => {
  let fixture: ComponentFixture<MobilePatientBookingsPage>;
  let navigateSpy: jest.Mock;

  beforeEach(async () => {
    navigateSpy = jest.fn().mockResolvedValue(true);

    await TestBed.configureTestingModule({
      imports: [MobilePatientBookingsPage],
      providers: [
        {
          provide: TokensService,
          useValue: {
            getMyBookings: () =>
              of({
                data: {
                  upcoming: [
                    {
                      id: 't1',
                      universalTrackingId: 'trk_m1',
                      tokenNumber: 7,
                      status: 'BOOKED',
                      doctorName: 'Dr. Mehta',
                      specialty: 'OPD',
                      clinicName: 'City Care',
                      clinicCity: 'BLR',
                      sessionId: 's1',
                      sessionType: 'MORNING',
                      sessionDate: '2026-12-10T00:00:00.000Z',
                      currentServingTokenNumber: 5,
                      peopleAhead: 2,
                      createdAt: '2026-12-10T08:00:00.000Z',
                    },
                  ],
                  past: [
                    {
                      id: 't0',
                      universalTrackingId: 'trk_p0',
                      tokenNumber: 3,
                      patientName: 'Asha',
                      status: 'COMPLETED',
                      doctorName: 'Dr. Rao',
                      specialty: 'OPD',
                      clinicName: 'City Care',
                      clinicCity: 'BLR',
                      sessionId: 's0',
                      sessionType: 'EVENING',
                      sessionDate: '2026-12-01T00:00:00.000Z',
                      currentServingTokenNumber: 3,
                      peopleAhead: 0,
                      createdAt: '2026-12-01T17:00:00.000Z',
                      checkupStartedAt: null,
                    },
                  ],
                },
              }),
          },
        },
        { provide: Router, useValue: { navigate: navigateSpy } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(MobilePatientBookingsPage);
    fixture.detectChanges();
  });

  it('should navigate to live tracking on upcoming booking tap and show detail modal on past tap', () => {
    const upcomingBtn = fixture.nativeElement.querySelector(
      '.booking-card--upcoming',
    ) as HTMLButtonElement;
    upcomingBtn.click();
    expect(navigateSpy).toHaveBeenCalledWith(['/track', 'trk_m1']);

    const toggle = fixture.nativeElement.querySelector('.section-toggle') as HTMLButtonElement;
    toggle.click();
    fixture.detectChanges();

    const pastBtn = fixture.nativeElement.querySelector('.booking-card--past') as HTMLButtonElement;
    pastBtn.click();
    fixture.detectChanges();

    const modalText = fixture.nativeElement.querySelector('.detail-modal')?.textContent as string;
    expect(modalText).toContain('trk_p0');
    expect(modalText).toContain('Not started');
  });
});
