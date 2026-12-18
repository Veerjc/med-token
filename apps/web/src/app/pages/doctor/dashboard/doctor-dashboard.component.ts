import {
  ChangeDetectionStrategy,
  Component,
  OnDestroy,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { Subject, interval, merge, takeUntil } from 'rxjs';
import {
  AuthService,
  DiscoveryService,
  QueueSocketService,
  TokensService,
} from '@medical-proj/shared-data-access';
import { ThemeService, StatusBadgeComponent } from '@medical-proj/shared-ui';
import { DoctorStatusSelectComponent } from '../../../shared/components/doctor-status-select/doctor-status-select.component';

export type DoctorStatus = 'OPD_STARTED' | 'LUNCH_BREAK' | 'ON_ROUNDS' | 'EMERGENCY_DUTY';

export interface QueuePatient {
  tokenNumber: number;
  name: string;
  age: number;
  gender: string;
  visitType: 'First Visit' | 'Follow-up' | 'Routine Check-up';
  vitalsReady: boolean;
  bp?: string;
}

@Component({
  selector: 'med-doctor-dashboard',
  imports: [CommonModule, StatusBadgeComponent, DoctorStatusSelectComponent],
  templateUrl: './doctor-dashboard.component.html',
  styleUrl: './doctor-dashboard.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DoctorDashboardComponent implements OnInit, OnDestroy {
  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);
  private readonly discovery = inject(DiscoveryService);
  private readonly tokensService = inject(TokensService);
  private readonly socketService = inject(QueueSocketService);
  readonly theme = inject(ThemeService);

  private readonly destroy$ = new Subject<void>();

  // Doctor Details (populated from auth/backend; blank if unavailable)
  readonly doctorName = signal<string>('');
  readonly specialty = signal<string>('');
  readonly clinicName = signal<string>('');
  readonly roomNumber = signal<string>('');

  // Operational Status
  readonly doctorStatus = signal<DoctorStatus>('LUNCH_BREAK');

  // Shift
  readonly activeShift = signal<string>('MORNING');
  readonly todaySessions = signal<Array<Record<string, unknown>>>([]);
  readonly activeSessionId = signal<string>('');

  // Capacity Engine
  readonly bookedTokens = signal<number>(0);
  readonly waitingCount = signal<number>(0);
  readonly completedCount = signal<number>(0);
  readonly avgMinutesPerPatient = signal<number>(0);
  readonly capacityLimit = signal<number>(0);
  readonly isQueueLocked = signal<boolean>(false);

  // Confirmation Dialog for Lock / Expand
  readonly pendingConfirmAction = signal<'LOCK' | 'EXPAND' | null>(null);

  // Active Patient Serving
  readonly currentPatient = signal<QueuePatient | null>(null);

  // Upcoming Patients
  readonly upcomingPatients = signal<QueuePatient[]>([]);

  // Dynamic CTA Text ("Start OPD" vs "Continue OPD")
  readonly opdCtaLabel = computed(() =>
    this.doctorStatus() === 'OPD_STARTED' ? 'Continue OPD' : 'Start OPD',
  );

  // Computed Capacity Percentage
  readonly capacityPercentage = computed(() => {
    const limit = this.capacityLimit();
    if (limit <= 0) return 0;
    return Math.min(100, Math.round((this.bookedTokens() / limit) * 100));
  });

  ngOnInit(): void {
    this.loadDashboardData();

    // Auto-reload every 30 seconds
    interval(30_000)
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => this.loadDashboardData());

    // Real-time reload on any WebSocket token/queue event (including new token bookings)
    merge(
      this.socketService.onStateUpdated$,
      this.socketService.onTokenCalled$,
      this.socketService.onTokenServing$,
      this.socketService.onTokenCompleted$,
      this.socketService.onTokenHeld$,
      this.socketService.onReconnected$,
    )
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => this.loadDashboardData());
  }

  ngOnDestroy(): void {
    this.socketService.leaveSession();
    this.destroy$.next();
    this.destroy$.complete();
  }

  loadDashboardData(): void {
    const user = this.authService.currentUser();
    if (user?.name) {
      this.doctorName.set(user.name);
    }
    if (!user?.id) return;

    this.discovery.search({ query: user.name || undefined }).subscribe({
      next: res => {
        const match =
          res.data?.find(
            (d: { userId?: string; user?: { id?: string } }) =>
              d.userId === user.id || d.user?.id === user.id,
          ) || res.data?.[0];
        if (match) {
          if (match.id && typeof this.socketService.joinDoctor === 'function') {
            this.socketService.joinDoctor(match.id);
          }
          this.doctorName.set(match.user?.name || this.doctorName());
          this.specialty.set(match.specialization || '');
          this.clinicName.set(match.clinic?.name || '');
          this.roomNumber.set(match.roomNumber || '');
          this.capacityLimit.set(match.dailyTokenCap ?? match.defaultTokenCapacity ?? 0);

          const sessionsList = (match.sessions ?? []) as Array<Record<string, unknown>>;
          if (sessionsList.length > 0) {
            this.todaySessions.set(sessionsList);
            const selected =
              sessionsList.find(s => String(s['id'] ?? '') === this.activeSessionId()) ??
              sessionsList[0];
            this.hydrateSession(selected);
            return;
          }
        }
        this.loadActiveSessionFallback(user.clinicId, user.id);
      },
      error: () => {
        this.loadActiveSessionFallback(user.clinicId, user.id);
      },
    });
  }

  private loadActiveSessionFallback(clinicId: string | null | undefined, userId: string): void {
    const today = new Date().toISOString().slice(0, 10);
    this.authService
      .getActiveSessions({
        ...(clinicId ? { clinicId } : {}),
        date: today,
      })
      .subscribe({
        next: res => {
          const sessions = (res?.data ?? []) as Array<Record<string, unknown>>;
          const doctorSessions = sessions.filter(s => {
            const doc = s['doctor'] as { userId?: string; user?: { id?: string } } | undefined;
            return doc?.userId === userId || doc?.user?.id === userId;
          });
          const listToUse = doctorSessions.length > 0 ? doctorSessions : sessions;
          this.todaySessions.set(listToUse);
          const matched =
            listToUse.find(s => String(s['id'] ?? '') === this.activeSessionId()) ?? listToUse[0];
          if (matched) {
            this.hydrateSession(matched);
          }
        },
      });
  }

  selectSession(session: Record<string, unknown>): void {
    this.hydrateSession(session);
  }

  formatSessionLabel(session: Record<string, unknown>): string {
    const type = String(session['sessionType'] || 'MORNING').toUpperCase();
    const map: Record<string, string> = {
      MORNING: '☀️ Morning Shift',
      AFTERNOON: '🌤️ Afternoon Shift',
      EVENING: '🌅 Evening Shift',
      NIGHT: '🌙 Night Shift',
    };
    const base = map[type] || `${type} Shift`;
    const start = String(session['startTime'] || '');
    const end = String(session['endTime'] || '');
    return start && end ? `${base} (${start} – ${end})` : base;
  }

  private hydrateSession(session: Record<string, unknown>): void {
    const sessId = String(session['id'] ?? '');
    if (!sessId) return;

    this.activeSessionId.set(sessId);
    this.socketService.joinSession(sessId);

    if (session['tokenCapacity']) {
      this.capacityLimit.set(Number(session['tokenCapacity']));
    }
    if (session['rollingAvgDurationSeconds']) {
      this.avgMinutesPerPatient.set(Math.round(Number(session['rollingAvgDurationSeconds']) / 60));
    }
    const status = String(session['status'] ?? '') as DoctorStatus;
    if (
      status === 'OPD_STARTED' ||
      status === 'LUNCH_BREAK' ||
      status === 'ON_ROUNDS' ||
      status === 'EMERGENCY_DUTY'
    ) {
      this.doctorStatus.set(status);
    }
    if (session['sessionType'] === 'EVENING' || session['sessionType'] === 'MORNING') {
      this.activeShift.set(session['sessionType']);
    }

    this.tokensService.getSessionTokens(sessId).subscribe({
      next: res => {
        const list = (Array.isArray(res?.data) ? res.data : (res?.data?.tokens ?? [])) as Array<
          Record<string, unknown>
        >;
        if (!Array.isArray(list)) return;

        const nonCancelled = list.filter(t => t['status'] !== 'CANCELLED');
        const completed = nonCancelled.filter(t => t['status'] === 'COMPLETED').length;
        const waiting = nonCancelled.filter(
          t => t['status'] === 'BOOKED' || t['status'] === 'WAITING',
        );
        const active = nonCancelled.find(
          t =>
            t['status'] === 'SERVING' || t['status'] === 'IN_PROGRESS' || t['status'] === 'CALLED',
        );

        this.bookedTokens.set(nonCancelled.length);
        this.completedCount.set(completed);
        this.waitingCount.set(waiting.length);

        this.currentPatient.set(active ? this.mapQueuePatient(active) : null);
        this.upcomingPatients.set(waiting.slice(0, 3).map(t => this.mapQueuePatient(t)));
      },
    });
  }

  private mapQueuePatient(t: Record<string, unknown>): QueuePatient {
    const patient = (t['patient'] ?? {}) as Record<string, unknown>;
    return {
      tokenNumber: Number(t['tokenNumber'] ?? 0),
      name: String(t['patientName'] ?? patient['name'] ?? 'Patient'),
      age: Number(t['patientAge'] ?? 0),
      gender: String(t['patientGender'] ?? ''),
      visitType: 'Routine Check-up',
      vitalsReady: Boolean(t['bpSystolic'] && t['bpDiastolic']),
      bp:
        t['bpSystolic'] && t['bpDiastolic'] ? `${t['bpSystolic']}/${t['bpDiastolic']}` : undefined,
    };
  }

  setStatus(status: DoctorStatus): void {
    this.doctorStatus.set(status);
  }

  setShift(shift: 'MORNING' | 'EVENING'): void {
    this.activeShift.set(shift);
  }

  requestExpandCapacity(): void {
    this.pendingConfirmAction.set('EXPAND');
  }

  requestToggleQueueLock(): void {
    this.pendingConfirmAction.set('LOCK');
  }

  confirmPendingAction(): void {
    const action = this.pendingConfirmAction();
    if (action === 'EXPAND') {
      this.expandCapacity();
    } else if (action === 'LOCK') {
      this.toggleQueueLock();
    }
    this.pendingConfirmAction.set(null);
  }

  cancelPendingAction(): void {
    this.pendingConfirmAction.set(null);
  }

  expandCapacity(): void {
    this.capacityLimit.update(c => c + 5);
  }

  toggleQueueLock(): void {
    this.isQueueLocked.update(locked => !locked);
  }

  enterLiveQueue(): void {
    this.router.navigate(['/doctor/queue']);
  }

  openSchedule(): void {
    this.router.navigate(['/doctor/schedule']);
  }

  openNewSession(): void {
    this.router.navigate(['/sessions/new']);
  }
}
