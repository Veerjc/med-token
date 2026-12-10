import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { AuthService } from '@medical-proj/shared-data-access';
import { authInterceptor } from './auth.interceptor';

describe('mobile authInterceptor', () => {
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

  it('should attach Bearer token and handle 401 on protected endpoints', () => {
    http.get('/api/tokens/my').subscribe({ error: () => undefined });
    const req = httpMock.expectOne('/api/tokens/my');
    expect(req.request.headers.get('Authorization')).toBe('Bearer valid-token');
    req.flush({}, { status: 401, statusText: 'Unauthorized' });
    expect(mockAuthService.handleSessionExpired).toHaveBeenCalledTimes(1);
  });
});
