import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { of } from 'rxjs';
import { TokensService } from '@medical-proj/shared-data-access';
import { PatientBookingsComponent } from './patient-bookings.component';

describe('PatientBookingsComponent', () => {
  let fixture: ComponentFixture<PatientBookingsComponent>;
  let navigateSpy: jest.Mock;

  beforeEach(async () => {
    navigateSpy = jest.fn().mockResolvedValue(true);

    await TestBed.configureTestingModule({
      imports: [PatientBookingsComponent],
      providers: [
        {
          provide: TokensService,
          useValue: {
            getMyBookings: jest.fn().mockReturnValue(
              of({
                success: true,
                data: {
                  upcoming: [
                    {
                      id: 'tok_1',
                      universalTrackingId: 'trk_live_1',
                      tokenNumber: 12,
                      status: 'BOOKED',
                      doctorName: 'Dr. Mehta',
                      specialty: 'Cardiology',
                      clinicName: 'City Care',
                      clinicCity: 'Bengaluru',
                      sessionId: 'ses_1',
                      sessionType: 'MORNING',
                      sessionDate: '2026-12-09T00:00:00.000Z',
                      currentServingTokenNumber: 9,
                      peopleAhead: 3,
                      createdAt: '2026-12-09T09:00:00.000Z',
                    },
                  ],
                  past: [
                    {
                      id: 'tok_0',
                      universalTrackingId: 'trk_old_0',
                      tokenNumber: 4,
                      patientName: 'Asha Patil',
                      status: 'COMPLETED',
                      doctorName: 'Dr. Rao',
                      specialty: 'General OPD',
                      clinicName: 'City Care',
                      clinicCity: 'Bengaluru',
                      sessionId: 'ses_0',
                      sessionType: 'EVENING',
                      sessionDate: '2026-12-01T00:00:00.000Z',
                      currentServingTokenNumber: 4,
                      peopleAhead: 0,
                      createdAt: '2026-12-01T17:00:00.000Z',
                      checkupStartedAt: '2026-12-01T17:25:00.000Z',
                    },
                  ],
                },
              }),
            ),
          },
        },
        { provide: Router, useValue: { navigate: navigateSpy } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(PatientBookingsComponent);
    fixture.detectChanges();
  });

  it('should render upcoming bookings and expand/collapse past bookings', () => {
    const initialText = fixture.nativeElement.textContent as string;
    expect(initialText).toContain('Upcoming Bookings');
    expect(initialText).toContain('Past Bookings');
    expect(initialText).toContain('Dr. Mehta');
    expect(initialText).toContain('#12');
    expect(initialText).toContain('3 people ahead');
    expect(initialText).not.toContain('Dr. Rao');

    const toggleBtn = fixture.nativeElement.querySelector('.section-toggle') as HTMLButtonElement;
    toggleBtn.click();
    fixture.detectChanges();

    const expandedText = fixture.nativeElement.textContent as string;
    expect(expandedText).toContain('Dr. Rao');
    expect(expandedText).toContain('#4');

    toggleBtn.click();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent as string).not.toContain('Dr. Rao');
  });

  it('should route to live tracking link when clicking an upcoming booking', () => {
    const upcomingCard = fixture.nativeElement.querySelector(
      '.booking-card--upcoming',
    ) as HTMLButtonElement;
    upcomingCard.click();

    expect(navigateSpy).toHaveBeenCalledWith(['/track', 'trk_live_1']);
  });

  it('should show only token num, name, doc, type, booking time, and consultation start on clicking a past booking', () => {
    const toggleBtn = fixture.nativeElement.querySelector('.section-toggle') as HTMLButtonElement;
    toggleBtn.click();
    fixture.detectChanges();

    const pastCard = fixture.nativeElement.querySelector(
      '.booking-card--past',
    ) as HTMLButtonElement;
    pastCard.click();
    fixture.detectChanges();

    const modalText = fixture.nativeElement.querySelector('.past-detail-modal')
      ?.textContent as string;
    expect(modalText).toContain('trk_old_0');
    expect(modalText).toContain('#4');
    expect(modalText).toContain('Asha Patil');
    expect(modalText).toContain('Dr. Rao');
    expect(modalText).toContain('EVENING');
    expect(modalText).toContain('Time of Booking');
    expect(modalText).toContain('Start of Consultation');
    expect(navigateSpy).not.toHaveBeenCalled();
  });
});
