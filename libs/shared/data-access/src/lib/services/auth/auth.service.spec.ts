import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { Router } from '@angular/router';
import { AuthService } from './auth.service';
import { UserRole } from '@medical-proj/shared-models';

function createJwtWithExp(expSeconds: number): string {
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payload = btoa(JSON.stringify({ sub: 'usr_01', exp: expSeconds }));
  return `${header}.${payload}.sig`;
}

describe('AuthService', () => {
  let service: AuthService;
  let httpMock: HttpTestingController;

  const mockUser = {
    id: 'usr_01',
    phone: '+919876543210',
    role: UserRole.PATIENT,
    createdAt: new Date().toISOString(),
  };

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [AuthService],
    });
    service = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should initialize with null user and unauthenticated state', () => {
    expect(service.currentUser()).toBeNull();
    expect(service.accessToken()).toBeNull();
    expect(service.isAuthenticated()).toBe(false);
  });

  it('should send OTP via POST /api/auth/send-otp', () => {
    service.sendOtp('+919876543210').subscribe(res => {
      expect(res.data.trackingId).toBe('tr_123');
    });

    const req = httpMock.expectOne('/api/auth/send-otp');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ phone: '+919876543210' });
    req.flush({ success: true, data: { message: 'OTP sent', trackingId: 'tr_123' } });
  });

  it('should verify OTP, save token in signals, and update isAuthenticated', () => {
    service.verifyOtp('+919876543210', '123456').subscribe(res => {
      expect(service.accessToken()).toBe('mock_jwt_token');
      expect(service.currentUser()?.id).toBe('usr_01');
      expect(service.isAuthenticated()).toBe(true);
      expect(localStorage.getItem('med_access_token')).toBe('mock_jwt_token');
    });

    const req = httpMock.expectOne('/api/auth/verify-otp');
    expect(req.request.method).toBe('POST');
    req.flush({
      success: true,
      data: { accessToken: 'mock_jwt_token', user: mockUser },
    });
  });

  it('should clear signals and localStorage on logout', () => {
    localStorage.setItem('med_access_token', 'token_123');
    service.logout();

    expect(service.accessToken()).toBeNull();
    expect(service.currentUser()).toBeNull();
    expect(service.isAuthenticated()).toBe(false);
    expect(localStorage.getItem('med_access_token')).toBeNull();
  });

  it('should detect expired JWT and clear storage on hydrate', () => {
    const expiredToken = createJwtWithExp(Math.floor(Date.now() / 1000) - 60);
    localStorage.setItem('med_access_token', expiredToken);
    localStorage.setItem('med_user', JSON.stringify(mockUser));

    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [AuthService],
    });
    const freshService = TestBed.inject(AuthService);

    expect(freshService.isAuthenticated()).toBe(false);
    expect(freshService.accessToken()).toBeNull();
    expect(localStorage.getItem('med_access_token')).toBeNull();
  });

  it('should auto logout and navigate to /login as soon as JWT expires', () => {
    jest.useFakeTimers();
    const navigateSpy = jest.fn().mockResolvedValue(true);

    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [
        AuthService,
        { provide: Router, useValue: { url: '/doctor/dashboard', navigate: navigateSpy } },
      ],
    });
    const timedService = TestBed.inject(AuthService);
    const timedHttp = TestBed.inject(HttpTestingController);

    const token = createJwtWithExp(Math.floor(Date.now() / 1000) + 10);
    timedService.login('doc@example.com', 'secret').subscribe();
    const req = timedHttp.expectOne('/api/auth/login');
    req.flush({ success: true, data: { accessToken: token, user: mockUser } });

    expect(timedService.isAuthenticated()).toBe(true);

    jest.advanceTimersByTime(10_500);

    expect(timedService.isAuthenticated()).toBe(false);
    expect(timedService.accessToken()).toBeNull();
    expect(navigateSpy).toHaveBeenCalledWith(['/login']);
    timedHttp.verify();
    jest.useRealTimers();
  });
});
