import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  OnDestroy,
  OnInit,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { IonContent, IonSpinner } from '@ionic/angular';
import { Subject, takeUntil } from 'rxjs';
import { QueueSocketService, TokensService } from '@medical-proj/shared-data-access';
import {
  HeroCardState,
  playDingDongTwice,
  QueueRailComponent,
  startTurnAlarmLoop,
  TokenHeroCardComponent,
  unlockQueueAudio,
} from '@medical-proj/shared-ui';
import { NativeBridgeService } from '../../../core/services/native-bridge.service';

@Component({
  selector: 'app-mobile-patient-tracking',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    IonContent,
    IonSpinner,
    TokenHeroCardComponent,
    QueueRailComponent,
  ],
  templateUrl: './tracking.page.html',
  styleUrl: './tracking.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MobilePatientTrackingPage implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly tokensService = inject(TokensService);
  private readonly socketService = inject(QueueSocketService);
  private readonly nativeBridge = inject(NativeBridgeService);
  private readonly destroy$ = new Subject<void>();
  private lastAlertedAhead: number | null = null;
  private alarmDismissed = false;
  private stopAlarmFn: (() => void) | null = null;

  readonly showTurnAlarm = signal(false);
  readonly shareFeedback = signal<string | null>(null);

  readonly isLoading = signal(true);
  readonly isCancelling = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly trackingCode = signal('');
  readonly tokenId = signal('');
  readonly sessionId = signal('');

  readonly tokenNumber = signal(0);
  readonly status = signal<HeroCardState>('WAITING');
  readonly servingToken = signal<number | null>(null);
  readonly tokensAhead = signal(0);
  readonly estimatedWaitMins = signal('');
  readonly doctorName = signal('');
  readonly clinicName = signal('');
  readonly roomNumber = signal('');
  readonly clinicMapUrl = signal('https://maps.google.com');
  readonly completedAt = signal<string | null>(null);

  readonly isAmberAlert = computed(() => {
    const ahead = this.tokensAhead();
    return this.status() === 'WAITING' && ahead > 0 && ahead <= 3;
  });

  ngOnInit(): void {
    const code = this.route.snapshot.paramMap.get('trackingCode') || '';
    if (!code) {
      this.isLoading.set(false);
      this.errorMessage.set('Invalid tracking code.');
      return;
    }
    this.trackingCode.set(code);
    unlockQueueAudio();
    this.loadTracking(code);

    this.socketService.onTokenServing$.pipe(takeUntil(this.destroy$)).subscribe(data => {
      if (data?.tokenNumber === this.tokenNumber()) {
        this.status.set('SERVING');
        this.triggerTurnAlarmIfNeeded();
      }
      if (data?.tokenNumber !== undefined) {
        this.servingToken.set(data.tokenNumber);
      }
    });

    this.socketService.onTokenCompleted$.pipe(takeUntil(this.destroy$)).subscribe(data => {
      if (
        (data?.tokenId && data.tokenId === this.tokenId()) ||
        (data?.tokenNumber !== undefined && data.tokenNumber === this.tokenNumber())
      ) {
        this.stopTurnAlarm();
        this.status.set('COMPLETED');
        this.tokensAhead.set(0);
        this.completedAt.set(data?.timestamp || new Date().toISOString());
        return;
      }
      this.tokensAhead.update(c => Math.max(0, c - 1));
      this.checkQueueStepAlert();
    });

    this.socketService.onStateUpdated$.pipe(takeUntil(this.destroy$)).subscribe(data => {
      if (data?.servingToken !== undefined) this.servingToken.set(data.servingToken);
      if (data?.tokensAhead !== undefined) {
        this.tokensAhead.set(data.tokensAhead);
        this.checkQueueStepAlert();
      } else if (this.trackingCode()) {
        this.loadTracking(this.trackingCode());
      }
    });
  }

  ngOnDestroy(): void {
    this.stopTurnAlarm();
    this.destroy$.next();
    this.destroy$.complete();
  }

  loadTracking(code: string): void {
    this.tokensService.trackToken(code).subscribe({
      next: res => {
        const data = res.data;
        const tok = data?.token;
        const queue = data?.queueState;
        const doc = data?.doctor;
        const clinic = data?.clinic;
        if (!tok) {
          this.errorMessage.set('Tracking token not found.');
          this.isLoading.set(false);
          return;
        }
        this.tokenId.set(tok.id || '');
        this.sessionId.set(data?.session?.id || '');
        this.tokenNumber.set(Number(tok.tokenNumber || 0));
        this.status.set(this.mapStatus(tok.status));
        this.completedAt.set(tok.completedAt || tok.checkupCompletedAt || tok.updatedAt || null);
        this.servingToken.set(queue?.currentServingTokenNumber ?? null);
        this.tokensAhead.set(Number(queue?.tokensAhead ?? 0));
        this.estimatedWaitMins.set(String(queue?.estimatedWaitMinutes ?? '15'));
        this.doctorName.set(doc?.name || 'Attending Doctor');
        this.clinicName.set(clinic?.name || 'OPD Clinic');
        this.roomNumber.set(doc?.roomNumber || 'Room 1');
        const mapTarget =
          clinic?.mapUrl ||
          `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(clinic?.address || clinic?.name || 'Clinic')}`;
        this.clinicMapUrl.set(mapTarget);
        this.isLoading.set(false);

        if (data?.session?.id) {
          this.socketService.joinSession(data.session.id);
        }
        if (this.status() === 'SERVING') {
          this.triggerTurnAlarmIfNeeded();
        } else {
          this.checkQueueStepAlert();
        }
      },
      error: () => {
        this.errorMessage.set('Unable to load live tracking details.');
        this.isLoading.set(false);
      },
    });
  }

  cancelToken(): void {
    if (!this.tokenId() || this.isCancelling()) return;
    this.isCancelling.set(true);
    this.tokensService.cancelToken(this.tokenId(), { reason: 'Cancelled by patient' }).subscribe({
      next: () => {
        this.status.set('CANCELLED');
        this.isCancelling.set(false);
      },
      error: () => {
        this.isCancelling.set(false);
      },
    });
  }

  stopTurnAlarm(): void {
    this.alarmDismissed = true;
    this.stopAlarmFn?.();
    this.stopAlarmFn = null;
    this.showTurnAlarm.set(false);
  }

  async shareTrackingLink(): Promise<void> {
    const code = this.trackingCode();
    const url =
      typeof window !== 'undefined' ? `${window.location.origin}/track/${code}` : `/track/${code}`;
    const shareData = {
      title: `MedToken #${this.tokenNumber()}`,
      text: `Track my live OPD token #${this.tokenNumber()} with ${this.doctorName()}`,
      url,
    };
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        await navigator.share(shareData);
        return;
      }
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
        this.shareFeedback.set('✓ Tracking link copied!');
        setTimeout(() => this.shareFeedback.set(null), 2500);
      }
    } catch {
      // User cancelled share sheet
    }
  }

  private triggerTurnAlarmIfNeeded(): void {
    if (this.alarmDismissed || this.showTurnAlarm()) return;
    this.showTurnAlarm.set(true);
    this.stopAlarmFn?.();
    this.stopAlarmFn = startTurnAlarmLoop(() => {
      this.nativeBridge.triggerHaptic(600);
    });
  }

  private checkQueueStepAlert(): void {
    const ahead = this.tokensAhead();
    if (this.status() !== 'WAITING' || ahead <= 0 || ahead > 3) return;
    if (this.lastAlertedAhead === null || ahead < this.lastAlertedAhead) {
      this.lastAlertedAhead = ahead;
      this.nativeBridge.triggerHaptic([400, 120, 400]);
      if (ahead === 1) {
        playDingDongTwice();
      }
    }
  }

  private mapStatus(raw?: string): HeroCardState {
    switch (raw) {
      case 'SERVING':
      case 'CALLED':
        return 'SERVING';
      case 'ON_HOLD':
        return 'HELD';
      case 'COMPLETED':
        return 'COMPLETED';
      case 'CANCELLED':
        return 'CANCELLED';
      default:
        return 'WAITING';
    }
  }
}
