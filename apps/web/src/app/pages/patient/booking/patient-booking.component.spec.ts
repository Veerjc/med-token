import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { ActivatedRoute, convertToParamMap, Router } from '@angular/router';
import { of } from 'rxjs';
import { PatientBookingComponent } from './patient-booking.component';
import { DiscoveryService, TokensService } from '@medical-proj/shared-data-access';

describe('PatientBookingComponent', () => {
  let fixture: ComponentFixture<PatientBookingComponent>;
  let component: PatientBookingComponent;
  let tokensService: TokensService;
  let router: Router;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HttpClientTestingModule, RouterTestingModule, PatientBookingComponent],
      providers: [
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: { paramMap: convertToParamMap({ slug: 'apex-health-whitefield' }) },
          },
        },
        {
          provide: DiscoveryService,
          useValue: {
            resolveClinicQr: () => of({ success: true, data: { name: 'Apex Clinic' } }),
          },
        },
        {
          provide: TokensService,
          useValue: {
            bookToken: () =>
              of({ success: true, data: { tokenNumber: 14, trackingId: 'trk_123' } }),
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(PatientBookingComponent);
    component = fixture.componentInstance;
    tokensService = TestBed.inject(TokensService);
    router = TestBed.inject(Router);
    fixture.detectChanges();
  });

  it('should initialize and display clinic name', () => {
    expect(component.clinicName()).toBe('Apex Clinic');
  });

  it('should disable booking button when phone number is less than 10 digits', () => {
    component.phone.set('98765');
    fixture.detectChanges();
    expect(component.isFormValid()).toBe(false);
  });

  it('should enable booking button when a valid 10-digit phone is entered', () => {
    component.selectedSessionId.set('sess_morning');
    component.phone.set('9876543210');
    fixture.detectChanges();
    expect(component.isFormValid()).toBe(true);
  });

  it('should calculate totalFee as consultationFee + platformFee', () => {
    component.consultationFee.set(500);
    component.platformFee.set(15);
    expect(component.totalFee()).toBe(515);
  });

  it('should call TokensService.bookToken and navigate to live tracking on submit', () => {
    const bookSpy = jest.spyOn(tokensService, 'bookToken');
    const navSpy = jest.spyOn(router, 'navigate').mockResolvedValue(true);

    component.selectedSessionId.set('sess_morning');
    component.phone.set('9876543210');
    component.patientName.set('Rajesh Kumar');
    component.submitBooking();

    expect(bookSpy).toHaveBeenCalledWith({
      sessionId: 'sess_morning',
      patientPhone: '+919876543210',
      patientName: 'Rajesh Kumar',
    });
    expect(navSpy).toHaveBeenCalledWith(['/track', 'trk_123']);
  });
});
