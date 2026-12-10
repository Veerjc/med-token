import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { AuthService } from '@medical-proj/shared-data-access';
import { LoginComponent } from './login.component';

describe('LoginComponent', () => {
  let component: LoginComponent;
  let fixture: ComponentFixture<LoginComponent>;
  let router: Router;
  let authServiceMock: {
    login: jest.Mock;
    sendOtp: jest.Mock;
    verifyOtp: jest.Mock;
  };

  beforeEach(async () => {
    authServiceMock = {
      login: jest.fn().mockReturnValue(
        of({
          success: true,
          message: 'OK',
          timestamp: new Date().toISOString(),
          data: {
            accessToken: 'jwt-token',
            user: {
              id: 'u-1',
              phone: '+910000000000',
              email: 'super',
              name: 'Super Admin',
              role: 'SUPER_ADMIN',
            },
          },
        }),
      ),
      sendOtp: jest.fn().mockReturnValue(of({ success: true, data: { message: 'sent' } })),
      verifyOtp: jest.fn().mockReturnValue(
        of({
          success: true,
          data: {
            accessToken: 'jwt-otp',
            user: { id: 'u-2', phone: '+919876543210', role: 'DOCTOR' },
          },
        }),
      ),
    };

    await TestBed.configureTestingModule({
      imports: [LoginComponent],
      providers: [{ provide: AuthService, useValue: authServiceMock }],
    }).compileComponents();

    fixture = TestBed.createComponent(LoginComponent);
    component = fixture.componentInstance;
    router = TestBed.inject(Router);
    jest.spyOn(router, 'navigate').mockResolvedValue(true);
    fixture.detectChanges();
  });

  it('should create login component and validate password form', () => {
    expect(component).toBeTruthy();
    expect(component.isPasswordFormValid()).toBe(false);

    component.identifier.set('super');
    component.password.set('Adminpw');
    expect(component.isPasswordFormValid()).toBe(true);
  });

  it('should redirect SUPER_ADMIN to /admin/directory after password login', () => {
    component.identifier.set('super');
    component.password.set('Adminpw');
    component.submitPasswordLogin();

    expect(authServiceMock.login).toHaveBeenCalledWith('super', 'Adminpw');
    expect(router.navigate).toHaveBeenCalledWith(['/admin/directory']);
  });

  it('should handle login failure gracefully', () => {
    authServiceMock.login.mockReturnValueOnce(
      throwError(() => ({ error: { message: 'Invalid email or password' } })),
    );
    component.identifier.set('super');
    component.password.set('wrongpw');
    component.submitPasswordLogin();

    expect(component.errorMessage()).toBe('Invalid email or password');
  });

  it('should send and verify mobile OTP and redirect by role', () => {
    component.setMode('OTP');
    component.phone.set('9876543210');
    component.requestMobileOtp();
    expect(authServiceMock.sendOtp).toHaveBeenCalledWith('+919876543210');
    expect(component.otpSent()).toBe(true);

    component.otpCode.set('123456');
    component.verifyMobileOtp();
    expect(authServiceMock.verifyOtp).toHaveBeenCalledWith('+919876543210', '123456');
    expect(router.navigate).toHaveBeenCalledWith(['/doctor/dashboard']);
  });
});
