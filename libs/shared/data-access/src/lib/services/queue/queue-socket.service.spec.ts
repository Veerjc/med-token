import { TestBed } from '@angular/core/testing';
import { QueueSocketService } from './queue-socket.service';

describe('QueueSocketService', () => {
  let service: QueueSocketService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [QueueSocketService],
    });
    service = TestBed.inject(QueueSocketService);
  });

  afterEach(() => {
    service.disconnect();
  });

  it('should initialize with disconnected state', () => {
    expect(service.isConnected()).toBe(false);
  });

  it('should expose typed observables for all queue state transitions', done => {
    service.onTokenCalled$.subscribe(payload => {
      expect(payload.tokenNumber).toBe(14);
      done();
    });

    (service as any).tokenCalledSubject.next({
      sessionId: 'ses_01',
      tokenNumber: 14,
      timestamp: new Date().toISOString(),
    });
  });

  it('should dispatch onTokenServing$ when consultation begins', done => {
    service.onTokenServing$.subscribe(payload => {
      expect(payload.status).toBe('SERVING');
      done();
    });

    (service as any).tokenServingSubject.next({
      sessionId: 'ses_01',
      tokenNumber: 14,
      status: 'SERVING',
      timestamp: new Date().toISOString(),
    });
  });

  it('should dispatch onReconnected$ when auto-recovering from dropped connection', done => {
    service.onReconnected$.subscribe(() => {
      done();
    });

    (service as any).reconnectedSubject.next();
  });
});
