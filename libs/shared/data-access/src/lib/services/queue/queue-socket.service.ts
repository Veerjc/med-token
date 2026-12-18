import { inject, Injectable, InjectionToken, PLATFORM_ID, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { io, Socket } from 'socket.io-client';
import { Observable, Subject } from 'rxjs';

export const API_BASE_URL = new InjectionToken<string>('API_BASE_URL');

export interface QueueEventPayload {
  sessionId: string;
  tokenId?: string;
  tokenNumber?: number;
  status?: string;
  servingToken?: number | null;
  tokensAhead?: number;
  estimatedWaitMins?: number | string;
  timestamp: string;
  [key: string]: any;
}

@Injectable({
  providedIn: 'root',
})
export class QueueSocketService {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly apiBaseUrl = inject(API_BASE_URL, { optional: true });
  private socket: Socket | null = null;
  private currentSessionId: string | null = null;
  private currentDoctorId: string | null = null;
  private currentUserId: string | null = null;

  /**
   * Reactive connection status signal
   */
  readonly isConnected = signal<boolean>(false);

  // Reactive Event Subjects
  private readonly tokenCalledSubject = new Subject<QueueEventPayload>();
  private readonly tokenServingSubject = new Subject<QueueEventPayload>();
  private readonly tokenCompletedSubject = new Subject<QueueEventPayload>();
  private readonly tokenHeldSubject = new Subject<QueueEventPayload>();
  private readonly tokenNoShowSubject = new Subject<QueueEventPayload>();
  private readonly stateUpdatedSubject = new Subject<QueueEventPayload>();
  private readonly doctorStatusChangedSubject = new Subject<QueueEventPayload>();
  private readonly notificationNewSubject = new Subject<Record<string, unknown>>();
  private readonly reconnectedSubject = new Subject<void>();

  // Public Event Observables
  readonly onTokenCalled$: Observable<QueueEventPayload> = this.tokenCalledSubject.asObservable();
  readonly onTokenServing$: Observable<QueueEventPayload> = this.tokenServingSubject.asObservable();
  readonly onTokenCompleted$: Observable<QueueEventPayload> =
    this.tokenCompletedSubject.asObservable();
  readonly onTokenHeld$: Observable<QueueEventPayload> = this.tokenHeldSubject.asObservable();
  readonly onTokenNoShow$: Observable<QueueEventPayload> = this.tokenNoShowSubject.asObservable();
  readonly onStateUpdated$: Observable<QueueEventPayload> = this.stateUpdatedSubject.asObservable();
  readonly onDoctorStatusChanged$: Observable<QueueEventPayload> =
    this.doctorStatusChangedSubject.asObservable();
  readonly onNotificationNew$: Observable<Record<string, unknown>> =
    this.notificationNewSubject.asObservable();
  readonly onReconnected$: Observable<void> = this.reconnectedSubject.asObservable();

  constructor() {
    if (isPlatformBrowser(this.platformId)) {
      this.initSocket();
    }
  }

  /**
   * Connect to the NestJS /queue WebSocket namespace with resilient auto-reconnect
   */
  private initSocket(): void {
    const normalizedBase = this.apiBaseUrl?.trim().replace(/\/+$/, '');
    const wsUrl = normalizedBase
      ? `${normalizedBase}/queue`
      : typeof window !== 'undefined'
        ? `${window.location.protocol}//${window.location.host}/queue`
        : '/queue';

    this.socket = io(wsUrl, {
      transports: ['polling', 'websocket'],
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
    });

    this.socket.on('connect', () => {
      this.isConnected.set(true);
      // Auto-rejoin active session/doctor rooms on connect or reconnect
      if (this.currentSessionId) {
        this.joinSession(this.currentSessionId);
        this.reconnectedSubject.next();
      }
      if (this.currentDoctorId) {
        this.joinDoctor(this.currentDoctorId);
      }
      if (this.currentUserId) {
        this.joinUser(this.currentUserId);
      }
    });

    this.socket.on('disconnect', () => {
      this.isConnected.set(false);
    });

    // Wire backend gateway domain events
    this.socket.on('queue:token_called', data => this.tokenCalledSubject.next(data));
    this.socket.on('queue:token_serving', data => this.tokenServingSubject.next(data));
    this.socket.on('queue:token_completed', data => this.tokenCompletedSubject.next(data));
    this.socket.on('queue:token_held', data => this.tokenHeldSubject.next(data));
    this.socket.on('queue:token_noshow', data => this.tokenNoShowSubject.next(data));
    this.socket.on('queue:state_updated', data => this.stateUpdatedSubject.next(data));
    this.socket.on('doctor:status_changed', data => this.doctorStatusChangedSubject.next(data));
    this.socket.on('notification:new', data => this.notificationNewSubject.next(data));
  }

  /**
   * Join a doctor's active session room (session:sessionId)
   */
  joinSession(sessionId: string): void {
    this.currentSessionId = sessionId;
    if (this.socket && this.socket.connected) {
      this.socket.emit('joinSession', { sessionId });
    }
  }

  joinDoctor(doctorId: string): void {
    this.currentDoctorId = doctorId;
    if (this.socket && this.socket.connected) {
      this.socket.emit('joinDoctor', { doctorId });
    }
  }

  joinUser(userId: string): void {
    this.currentUserId = userId;
    if (this.socket && this.socket.connected) {
      this.socket.emit('joinUser', { userId });
    }
  }

  /**
   * Leave the session room when patient exits screen or doctor ends shift
   */
  leaveSession(): void {
    if (this.currentSessionId && this.socket && this.socket.connected) {
      this.socket.emit('leaveSession', { sessionId: this.currentSessionId });
    }
    this.currentSessionId = null;
  }

  /**
   * Disconnect socket completely
   */
  disconnect(): void {
    this.leaveSession();
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
    this.isConnected.set(false);
  }
}
