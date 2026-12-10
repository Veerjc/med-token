import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { Router } from '@angular/router';
import { ReceptionistWalkinBookingComponent } from './receptionist-walkin-booking.component';

describe('ReceptionistWalkinBookingComponent', () => {
  let component: ReceptionistWalkinBookingComponent;
  let fixture: ComponentFixture<ReceptionistWalkinBookingComponent>;
  let router: Router;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HttpClientTestingModule, RouterTestingModule, ReceptionistWalkinBookingComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(ReceptionistWalkinBookingComponent);
    component = fixture.componentInstance;
    router = TestBed.inject(Router);
    jest.spyOn(router, 'navigate').mockResolvedValue(true);
    fixture.detectChanges();
  });

  it('should create the walkin booking component', () => {
    expect(component).toBeTruthy();
  });

  it('should calculate consultation fee and total fee properly', () => {
    // Regular OPD: 500 + 0 = 500
    expect(component.consultationFee()).toBe(500);
    expect(component.totalAmount()).toBe(500);

    // Follow-up: 0
    component.setConsultationType('FOLLOWUP');
    expect(component.consultationFee()).toBe(0);
    expect(component.totalAmount()).toBe(0);

    // Emergency: 500 + 200 = 700
    component.setConsultationType('EMERGENCY');
    expect(component.consultationFee()).toBe(700);
    expect(component.totalAmount()).toBe(700);
  });

  it('should handle phone lookup without hardcoded patient data', () => {
    component.phone.set('9999900000');
    component.lookupPhone();

    expect(component.isExistingPatient()).toBe(false);
    expect(component.patientName()).toBe('');
  });

  it('should toggle payment mode between CASH and UPI', () => {
    component.setPaymentMode('UPI');
    expect(component.paymentMode()).toBe('UPI');

    component.setPaymentMode('CASH');
    expect(component.paymentMode()).toBe('CASH');
  });

  it('should update vitals pre-check fields', () => {
    component.updateVital('bp', '125/80');
    expect(component.vitals().bp).toBe('125/80');
  });

  it('should require cash confirmation modal before issuing cash token', done => {
    component.patientName.set('Ramesh Kulkarni');
    component.setPaymentMode('CASH');
    component.issueWalkInToken();
    expect(component.showCashConfirmModal()).toBe(true);

    component.confirmCashCollection();
    expect(component.showCashConfirmModal()).toBe(false);
    expect(component.isIssuing()).toBe(true);

    setTimeout(() => {
      expect(component.issuedResult()).toBeTruthy();
      expect(component.issuedResult()?.tokenNumber).toBe(15);
      expect(component.issuedResult()?.totalAmount).toBe(component.totalAmount());
      done();
    }, 250);
  });

  it('should navigate back to roster on close', () => {
    component.closeDrawer();
    expect(router.navigate).toHaveBeenCalledWith(['/reception/roster']);
  });
});
