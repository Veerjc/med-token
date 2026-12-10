import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { AuthService } from '@medical-proj/shared-data-access';
import { authInterceptor } from './auth.interceptor';

describe('authInterceptor', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;
  let mockAuthService: {
    accessToken: ReturnType<typeof signal<string | null>>;
    isTokenExpired: jest.Mock;
    handleSessionExpired: jest.Mock;
  };

  beforeEach(() => {
    mockAuthService = {
      accessToken: signal<string | null>('valid-token'),
      isTokenExpired: jest.fn().mockReturnValue(false),
      handleSessionExpired: jest.fn(),
    };

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: mockAuthService },
      ],
    });

    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should attach Bearer token to outgoing requests', () => {
    http.get('/api/clinics').subscribe();
    const req = httpMock.expectOne('/api/clinics');
    expect(req.request.headers.get('Authorization')).toBe('Bearer valid-token');
    req.flush({});
  });

  it('should call handleSessionExpired on 401 response for protected endpoints', () => {
    http.get('/api/clinics').subscribe({ error: () => undefined });
    const req = httpMock.expectOne('/api/clinics');
    req.flush({ message: 'Unauthorized' }, { status: 401, statusText: 'Unauthorized' });

    expect(mockAuthService.handleSessionExpired).toHaveBeenCalledTimes(1);
  });

  it('should not call handleSessionExpired on 401 from /api/auth/login', () => {
    mockAuthService.accessToken.set(null);
    http.post('/api/auth/login', {}).subscribe({ error: () => undefined });
    const req = httpMock.expectOne('/api/auth/login');
    req.flush({ message: 'Invalid credentials' }, { status: 401, statusText: 'Unauthorized' });

    expect(mockAuthService.handleSessionExpired).not.toHaveBeenCalled();
  });

  it('should immediately call handleSessionExpired if token is already expired', () => {
    mockAuthService.isTokenExpired.mockReturnValue(true);
    let errored = false;
    http.get('/api/clinics').subscribe({
      error: () => {
        errored = true;
      },
    });

    httpMock.expectNone('/api/clinics');
    expect(mockAuthService.handleSessionExpired).toHaveBeenCalledTimes(1);
    expect(errored).toBe(true);
  });
});
