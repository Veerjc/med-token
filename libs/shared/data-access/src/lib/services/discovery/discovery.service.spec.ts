import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { DiscoveryService } from './discovery.service';

describe('DiscoveryService', () => {
  let service: DiscoveryService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [DiscoveryService],
    });
    service = TestBed.inject(DiscoveryService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should resolve clinic QR slug via GET /api/discovery/clinics/:slug', () => {
    service.resolveClinicQr('apex-health-whitefield').subscribe(res => {
      expect(res.data.name).toBe('Apex Health Clinic');
    });

    const req = httpMock.expectOne('/api/discovery/clinics/apex-health-whitefield');
    expect(req.request.method).toBe('GET');
    req.flush({ success: true, data: { id: 'cln_01', name: 'Apex Health Clinic' } });
  });

  it('should pass query params on search discovery', () => {
    service
      .search({ query: 'Cardio', city: 'Bangalore', specialization: 'Cardiology' })
      .subscribe(res => {
        expect(res.data.length).toBe(1);
      });

    const req = httpMock.expectOne(
      r =>
        r.url === '/api/discovery/search' &&
        r.params.get('query') === 'Cardio' &&
        r.params.get('city') === 'Bangalore' &&
        r.params.get('specialization') === 'Cardiology',
    );
    expect(req.request.method).toBe('GET');
    req.flush({ success: true, data: [{ doctorName: 'Dr. Sarah Jenkins' }] });
  });

  it('should resolve doctor by QR slug via GET /api/doctors/slug/:slug', () => {
    service.getDoctorBySlug('dr-sarah-jenkins').subscribe(res => {
      expect(res.data.id).toBe('doc_01');
    });

    const req = httpMock.expectOne('/api/doctors/slug/dr-sarah-jenkins');
    expect(req.request.method).toBe('GET');
    req.flush({ success: true, data: { id: 'doc_01', slug: 'dr-sarah-jenkins' } });
  });

  it('should retrieve doctor profile by ID via GET /api/doctors/:id', () => {
    service.getDoctorById('doc_01').subscribe(res => {
      expect(res.data.id).toBe('doc_01');
    });

    const req = httpMock.expectOne('/api/doctors/doc_01');
    expect(req.request.method).toBe('GET');
    req.flush({ success: true, data: { id: 'doc_01' } });
  });
});
