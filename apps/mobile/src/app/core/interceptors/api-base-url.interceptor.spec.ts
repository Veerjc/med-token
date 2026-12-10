import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { environment } from '../../../environments/environment';
import { apiBaseUrlInterceptor } from './api-base-url.interceptor';

describe('apiBaseUrlInterceptor', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;
  const originalApiUrl = environment.apiUrl;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([apiBaseUrlInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    environment.apiUrl = originalApiUrl;
    httpMock.verify();
  });

  it('should keep relative /api URLs when environment.apiUrl is empty', () => {
    environment.apiUrl = '';
    http.get('/api/clinics').subscribe();
    const req = httpMock.expectOne('/api/clinics');
    req.flush({});
  });

  it('should prepend normalized environment.apiUrl to /api requests', () => {
    environment.apiUrl = 'https://api.medtoken.in///';
    http.get('/api/clinics').subscribe();
    const req = httpMock.expectOne('https://api.medtoken.in/api/clinics');
    req.flush({});
  });

  it('should not modify external absolute URLs', () => {
    environment.apiUrl = 'https://api.medtoken.in';
    http.get('https://cdn.example.com/logo.png').subscribe();
    const req = httpMock.expectOne('https://cdn.example.com/logo.png');
    req.flush({});
  });
});
