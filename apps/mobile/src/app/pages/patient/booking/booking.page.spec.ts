import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router } from '@angular/router';
import { of } from 'rxjs';
import { AuthService, DiscoveryService, TokensService } from '@medical-proj/shared-data-access';
import { MobilePatientBookingPage } from './booking.page';

describe('MobilePatientBookingPage', () => {
  let component: MobilePatientBookingPage;
  let fixture: ComponentFixture<MobilePatientBookingPage>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MobilePatientBookingPage],
      providers: [
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: { get: () => 'doc_1' } } } },
        { provide: Router, useValue: { navigate: jest.fn() } },
        {
          provide: AuthService,
          useValue: { currentUser: () => ({ phone: '+919876543210', name: 'Asha' }) },
        },
        {
          provide: DiscoveryService,
          useValue: {
            resolveClinicQr: () =>
              of({
                data: {
                  name: 'City Care',
                  doctors: [
                    {
                      id: 'doc_1',
                      consultationFee: '500',
                      sessions: [
                        {
                          id: 's1',
                          sessionType: 'AFTERNOON',
                          startTime: '13:00',
                          endTime: '16:00',
                        },
                      ],
                    },
                  ],
                },
              }),
          },
        },
        {
          provide: TokensService,
          useValue: {
            bookToken: () => of({ data: { universalTrackingId: 'trk_1' } }),
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(MobilePatientBookingPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should compute numeric totalFee without string concatenation and support Afternoon Shift', () => {
    component.platformFee.set(15);
    expect(component.totalFee()).toBe(515);
    expect(component.getSessionLabel('AFTERNOON')).toBe('Afternoon Shift');
  });
});
