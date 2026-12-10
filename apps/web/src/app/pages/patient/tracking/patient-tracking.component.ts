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
import { ActivatedRoute, Router } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';
import { QueueSocketService, TokensService } from '@medical-proj/shared-data-access';
import {
  ThemeService,
  TokenHeroCardComponent,
  QueueRailComponent,
  HeroCardState,
} from '@medical-proj/shared-ui';

@Component({
  selector: 'med-patient-tracking',
  standalone: true,
  imports: [CommonModule, TokenHeroCardComponent, QueueRailComponent],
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
  private hasVibratedAlert = false;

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
          this.checkVibrationAlert();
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
      }
      this.servingToken.set(data.tokenNumber || this.servingToken());
    });

    // 2. Token Completed
    this.socketService.onTokenCompleted$.pipe(takeUntil(this.destroy$)).subscribe(() => {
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

  /**
   * Corner Case #3: One-shot sensory alert debounce
   */
  private checkVibrationAlert(): void {
    if (this.isAmberAlert() && !this.hasVibratedAlert) {
      this.hasVibratedAlert = true;
      if (typeof window !== 'undefined' && 'vibrate' in navigator) {
        navigator.vibrate([200, 100, 200]);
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
