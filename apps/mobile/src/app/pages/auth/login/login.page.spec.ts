import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { of } from 'rxjs';
import { AuthService } from '@medical-proj/shared-data-access';
import { MobileLoginPage } from './login.page';

describe('MobileLoginPage', () => {
  let component: MobileLoginPage;
  let fixture: ComponentFixture<MobileLoginPage>;
  let authSpy: { sendOtp: jest.Mock; verifyOtp: jest.Mock; login: jest.Mock };
  let navigateSpy: jest.Mock;

  beforeEach(async () => {
    authSpy = {
      sendOtp: jest.fn().mockReturnValue(of({ success: true, data: { message: 'sent' } })),
      verifyOtp: jest
        .fn()
        .mockReturnValue(
          of({ success: true, data: { accessToken: 'tok', user: { role: 'PATIENT' } } }),
        ),
      login: jest
        .fn()
        .mockReturnValue(
          of({ success: true, data: { accessToken: 'tok', user: { role: 'DOCTOR' } } }),
        ),
    };
    navigateSpy = jest.fn().mockResolvedValue(true);

    await TestBed.configureTestingModule({
      imports: [MobileLoginPage],
      providers: [
        { provide: AuthService, useValue: authSpy },
        { provide: Router, useValue: { navigate: navigateSpy } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(MobileLoginPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should normalize phone and send/verify OTP for patient login', () => {
    component.phone.set('9876543210');
    component.sendOtp();
    expect(authSpy.sendOtp).toHaveBeenCalledWith('+919876543210');
    expect(component.otpSent()).toBe(true);

    component.otp.set('123456');
    component.verifyOtp();
    expect(authSpy.verifyOtp).toHaveBeenCalledWith('+919876543210', '123456', true);
    expect(navigateSpy).toHaveBeenCalledWith(['/search']);
  });

  it('should login staff and redirect to role dashboard', () => {
    component.setMode('STAFF');
    component.email.set('doc@clinic.in');
    component.password.set('secret12');
    component.staffLogin();

    expect(authSpy.login).toHaveBeenCalledWith('doc@clinic.in', 'secret12');
    expect(navigateSpy).toHaveBeenCalledWith(['/doctor/dashboard']);
  });
});
