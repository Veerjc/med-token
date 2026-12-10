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
import { ActivatedRoute } from '@angular/router';
import { IonContent, IonSpinner } from '@ionic/angular';
import { Subject, takeUntil } from 'rxjs';
import { QueueSocketService, TokensService } from '@medical-proj/shared-data-access';
import { HeroCardState, QueueRailComponent, TokenHeroCardComponent } from '@medical-proj/shared-ui';

@Component({
  selector: 'app-mobile-patient-tracking',
  standalone: true,
  imports: [CommonModule, IonContent, IonSpinner, TokenHeroCardComponent, QueueRailComponent],
  templateUrl: './tracking.page.html',
  styleUrl: './tracking.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MobilePatientTrackingPage implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly tokensService = inject(TokensService);
  private readonly socketService = inject(QueueSocketService);
  private readonly destroy$ = new Subject<void>();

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
    this.loadTracking(code);

    this.socketService.onStateUpdated$.pipe(takeUntil(this.destroy$)).subscribe(() => {
      if (this.trackingCode()) {
        this.loadTracking(this.trackingCode());
      }
    });
  }

  ngOnDestroy(): void {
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
