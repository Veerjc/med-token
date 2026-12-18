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
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';
import { QueueSocketService, TokensService } from '@medical-proj/shared-data-access';
import {
  ThemeService,
  TokenHeroCardComponent,
  QueueRailComponent,
  HeroCardState,
  playDingDongTwice,
  startTurnAlarmLoop,
  triggerDeviceVibrate,
} from '@medical-proj/shared-ui';

@Component({
  selector: 'med-patient-tracking',
  standalone: true,
  imports: [CommonModule, RouterLink, TokenHeroCardComponent, QueueRailComponent],
  templateUrl: './patient-tracking.component.html',
  styleUrl: './patient-tracking.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PatientTrackingComponent implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly tokensService = inject(TokensService);
  private readonly socketService = inject(QueueSocketService);
  readonly theme = inject(ThemeService);

  private readonly destroy$ = new Subject<void>();
  private lastAlertedAhead: number | null = null;
  private alarmDismissed = false;
  private stopAlarmFn: (() => void) | null = null;

  readonly showTurnAlarm = signal<boolean>(false);
  readonly shareFeedback = signal<string | null>(null);

  // State Signals
  readonly isLoading = signal<boolean>(true);
  readonly errorMessage = signal<string | null>(null);
  readonly trackingCode = signal<string>('');
  readonly tokenId = signal<string>('');
  readonly sessionId = signal<string>('');

  // Token & Queue Signals
  readonly tokenNumber = signal<number>(0);
  readonly status = signal<HeroCardState>('WAITING');
  readonly servingToken = signal<number | null>(null);
  readonly tokensAhead = signal<number>(0);
  readonly estimatedWaitMins = signal<string>('');
  readonly doctorName = signal<string>('');
  readonly clinicName = signal<string>('');
  readonly roomNumber = signal<string>('');
  readonly clinicMapUrl = signal<string>('https://maps.google.com');
  readonly completedAt = signal<string | null>(null);

  // Computed Proactive Alert
  readonly isAmberAlert = computed(() => {
    const ahead = this.tokensAhead();
    return this.status() === 'WAITING' && ahead > 0 && ahead <= 3;
  });

  ngOnInit(): void {
    const code = this.route.snapshot.paramMap.get('trackingCode') || '';
    if (!code) {
      this.isLoading.set(false);
      this.errorMessage.set('Invalid tracking link.');
      return;
    }
    this.trackingCode.set(code);
    this.hydrateTokenData(code);
    this.listenToWebSocket();
  }

  ngOnDestroy(): void {
    this.stopTurnAlarm();
    this.socketService.leaveSession();
    this.destroy$.next();
    this.destroy$.complete();
  }

  private mapHeroStatus(rawStatus: string | undefined): HeroCardState {
    switch (rawStatus) {
      case 'IN_PROGRESS':
      case 'CALLED':
      case 'SERVING':
        return 'SERVING';
      case 'COMPLETED':
        return 'COMPLETED';
      case 'CANCELLED':
        return 'CANCELLED';
      case 'HELD':
      case 'ABSENT':
      case 'NO_SHOW':
        return 'SKIPPED';
      default:
        return 'WAITING';
    }
  }

  hydrateTokenData(code: string): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);
    this.tokensService.trackToken(code).subscribe({
      next: res => {
        const data = res?.data;
        if (data) {
          const tokenObj = data.token ?? data;
          const queueState = data.queueState ?? {};
          const doc = data.doctor ?? {};
          const clinic = data.clinic ?? {};
          const session = data.session ?? {};

          this.tokenId.set(tokenObj.id || '');
          const sessId = session.id || data.sessionId || '';
          this.sessionId.set(sessId);
          this.tokenNumber.set(tokenObj.tokenNumber ?? data.tokenNumber ?? 0);
          this.status.set(this.mapHeroStatus(tokenObj.status || data.status));
          this.completedAt.set(
            tokenObj.completedAt || tokenObj.checkupCompletedAt || tokenObj.updatedAt || null,
          );

          const ahead = queueState.tokensAhead ?? data.tokensAhead ?? 0;
          this.tokensAhead.set(ahead);

          const serving =
            queueState.currentServingTokenNumber ??
            session.currentServingTokenNumber ??
            data.servingToken ??
            null;
          this.servingToken.set(serving);

          const waitRange =
            queueState.estimatedWaitRange ||
            (queueState.estimatedWaitMinutes !== undefined
              ? `${queueState.estimatedWaitMinutes} mins`
              : '') ||
            data.estimatedWaitMins ||
            '';
          this.estimatedWaitMins.set(String(waitRange));

          this.doctorName.set(doc.user?.name || data.doctorName || '');
          this.clinicName.set(clinic.name || data.clinicName || '');
          this.roomNumber.set(doc.roomNumber || data.roomNumber || '');

          if (clinic.mapUrl) {
            this.clinicMapUrl.set(clinic.mapUrl);
          } else if (clinic.name || clinic.address) {
            const q = encodeURIComponent(`${clinic.name || ''} ${clinic.address || ''}`.trim());
            this.clinicMapUrl.set(`https://maps.google.com/?q=${q}`);
          }

          if (sessId) {
            this.socketService.joinSession(sessId);
          }
          if (this.status() === 'SERVING') {
            this.triggerTurnAlarmIfNeeded();
          } else {
            this.checkVibrationAlert();
          }
        } else {
          this.errorMessage.set('Token tracking details not found.');
        }
        this.isLoading.set(false);
      },
      error: err => {
        this.errorMessage.set(err?.error?.message || 'Unable to load live token tracking.');
        this.isLoading.set(false);
      },
    });
  }

  private listenToWebSocket(): void {
    // 1. Token Called / Serving
    this.socketService.onTokenServing$.pipe(takeUntil(this.destroy$)).subscribe(data => {
      if (data.tokenNumber === this.tokenNumber()) {
        this.status.set('SERVING');
        this.triggerTurnAlarmIfNeeded();
      }
      this.servingToken.set(data.tokenNumber || this.servingToken());
    });

    // 2. Token Completed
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
      this.checkVibrationAlert();
    });

    // 3. Queue State Metric Updates (Rolling Average & Wait Range)
    this.socketService.onStateUpdated$.pipe(takeUntil(this.destroy$)).subscribe(data => {
      if (data.servingToken !== undefined) this.servingToken.set(data.servingToken);
      if (data.tokensAhead !== undefined) this.tokensAhead.set(data.tokensAhead);
      if (data.estimatedWaitMins) this.estimatedWaitMins.set(String(data.estimatedWaitMins));
      this.checkVibrationAlert();
    });

    // 4. Corner Case #1: Basement Reconnect Catch-up
    this.socketService.onReconnected$.pipe(takeUntil(this.destroy$)).subscribe(() => {
      this.hydrateTokenData(this.trackingCode());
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
      triggerDeviceVibrate([500, 200, 500]);
    });
  }

  /**
   * Corner Case #3: Vibrate at each step 3 -> 2 -> 1 and play ding-dong twice at 1st
   */
  private checkVibrationAlert(): void {
    const ahead = this.tokensAhead();
    if (!this.isAmberAlert()) return;
    if (this.lastAlertedAhead === null || ahead < this.lastAlertedAhead) {
      this.lastAlertedAhead = ahead;
      triggerDeviceVibrate([250, 100, 250]);
      if (ahead === 1) {
        playDingDongTwice();
      }
    }
  }

  cancelToken(): void {
    if (!confirm('Are you sure you want to cancel your token?')) return;

    this.tokensService
      .cancelToken(this.tokenId(), { reason: 'Patient cancelled online' })
      .subscribe({
        next: () => {
          alert('Your token has been cancelled.');
          this.router.navigate(['/search']);
        },
        error: err => {
          alert(err?.error?.message || 'Cancellation failed.');
        },
      });
  }
}
