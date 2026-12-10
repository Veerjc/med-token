import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { Router } from '@angular/router';
import { PatientWalletComponent } from './patient-wallet.component';

describe('PatientWalletComponent', () => {
  let fixture: ComponentFixture<PatientWalletComponent>;
  let component: PatientWalletComponent;
  let router: Router;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HttpClientTestingModule, RouterTestingModule, PatientWalletComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(PatientWalletComponent);
    component = fixture.componentInstance;
    router = TestBed.inject(Router);
    fixture.detectChanges();
  });

  it('should initialize with clean empty state when unauthenticated', () => {
    expect(component.patientName()).toBe('Patient');
    expect(component.walletBalance()).toBe(0);
    expect(component.consultations().length).toBe(0);
  });

  it('should filter consultations by PRESCRIPTIONS and REFUNDS', () => {
    component.consultations.set([
      {
        id: 'c_01',
        tokenCode: 'T-14',
        date: 'Today',
        doctorName: 'Dr. A',
        doctorSlug: 'doc-a',
        specialty: 'Cardio',
        clinicName: 'Clinic A',
        status: 'COMPLETED',
      },
      {
        id: 'c_02',
        tokenCode: 'T-22',
        date: 'Yesterday',
        doctorName: 'Dr. B',
        doctorSlug: 'doc-b',
        specialty: 'Gen Med',
        clinicName: 'Clinic B',
        status: 'REFUNDED',
        refundAmount: 310,
      },
    ]);

    component.setFilter('PRESCRIPTIONS');
    expect(component.filteredConsultations().length).toBe(1);
    expect(component.filteredConsultations()[0].status).toBe('COMPLETED');

    component.setFilter('REFUNDS');
    expect(component.filteredConsultations().length).toBe(1);
    expect(component.filteredConsultations()[0].refundAmount).toBe(310);
  });

  it('should navigate to /track/:trackingId when active token track button is clicked', () => {
    const navSpy = jest.spyOn(router, 'navigate').mockResolvedValue(true);
    component.trackLiveToken('trk_demo123');

    expect(navSpy).toHaveBeenCalledWith(['/track', 'trk_demo123']);
  });

  it('should navigate to /rx/:tokenCode when view prescription is clicked', () => {
    const navSpy = jest.spyOn(router, 'navigate').mockResolvedValue(true);
    component.viewPrescription('T-14');

    expect(navSpy).toHaveBeenCalledWith(['/rx', 'T-14']);
  });
});
