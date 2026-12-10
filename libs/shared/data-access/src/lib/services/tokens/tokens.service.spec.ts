import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { TokensService } from './tokens.service';

describe('TokensService', () => {
  let service: TokensService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [TokensService],
    });
    service = TestBed.inject(TokensService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should book token online via POST /api/tokens/book', () => {
    const payload = {
      sessionId: 'ses_01',
      patientPhone: '+919876543210',
      patientName: 'Rajesh Kumar',
    };

    service.bookToken(payload).subscribe(res => {
      expect(res.data.tokenNumber).toBe(14);
      expect(res.data.trackingId).toBe('trk_abc123');
    });

    const req = httpMock.expectOne('/api/tokens/book');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(payload);
    req.flush({ success: true, data: { tokenNumber: 14, trackingId: 'trk_abc123' } });
  });

  it('should book token at counter via POST /api/tokens/counter-book', () => {
    const payload = {
      sessionId: 'ses_01',
      patientPhone: '+919876543210',
      patientName: 'Rajesh Kumar',
      paymentMode: 'CASH' as const,
    };

    service.counterBookToken(payload).subscribe(res => {
      expect(res.data.tokenNumber).toBe(15);
    });

    const req = httpMock.expectOne('/api/tokens/counter-book');
    expect(req.request.method).toBe('POST');
    req.flush({ success: true, data: { tokenNumber: 15 } });
  });

  it('should hydrate live tracking via GET /api/tokens/track/:trackingId', () => {
    service.trackToken('trk_abc123').subscribe(res => {
      expect(res.data.tokenNumber).toBe(14);
      expect(res.data.status).toBe('WAITING');
    });

    const req = httpMock.expectOne('/api/tokens/track/trk_abc123');
    expect(req.request.method).toBe('GET');
    req.flush({ success: true, data: { tokenNumber: 14, status: 'WAITING' } });
  });

  it('should cancel token via POST /api/tokens/:id/cancel', () => {
    service.cancelToken('tok_01', { reason: 'Emergency at home' }).subscribe(res => {
      expect(res.success).toBe(true);
    });

    const req = httpMock.expectOne('/api/tokens/tok_01/cancel');
    expect(req.request.method).toBe('POST');
    req.flush({ success: true, message: 'Token cancelled successfully' });
  });

  it('should fetch session tokens via GET /api/tokens/session/:sessionId', () => {
    service.getSessionTokens('ses_01').subscribe(res => {
      expect(res.data.tokens.length).toBe(2);
    });

    const req = httpMock.expectOne('/api/tokens/session/ses_01');
    expect(req.request.method).toBe('GET');
    req.flush({ success: true, data: { tokens: [{}, {}] } });
  });
});
