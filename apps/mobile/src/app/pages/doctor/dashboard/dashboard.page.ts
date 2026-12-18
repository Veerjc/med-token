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
import { Router } from '@angular/router';
import { IonContent } from '@ionic/angular';
import { Subject, interval, merge, takeUntil } from 'rxjs';
import { AuthService, QueueSocketService, TokensService } from '@medical-proj/shared-data-access';
import { StatusBadgeComponent } from '@medical-proj/shared-ui';
import {
  DoctorOperationalStatus,
  MobileDoctorStatusSelectComponent,
} from '../../../shared/components/doctor-status-select/doctor-status-select.component';

@Component({
  selector: 'app-mobile-doctor-dashboard',
  standalone: true,
  imports: [CommonModule, IonContent, StatusBadgeComponent, MobileDoctorStatusSelectComponent],
  templateUrl: './dashboard.page.html',
  styleUrl: './dashboard.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MobileDoctorDashboardPage implements OnInit, OnDestroy {
  private readonly auth = inject(AuthService);
  private readonly tokens = inject(TokensService);
  private readonly socket = inject(QueueSocketService);
  private readonly router = inject(Router);
  private readonly destroy$ = new Subject<void>();

  readonly doctorStatus = signal<DoctorOperationalStatus>('OPD_STARTED');
  readonly activeShift = signal<string>('MORNING');
  readonly todaySessions = signal<Array<Record<string, unknown>>>([]);
  readonly activeSessionId = signal('');
  readonly specialty = signal('General OPD');
  readonly clinicName = signal('OPD Clinic');
  readonly roomNumber = signal('Room 1');
  readonly capacityLimit = signal(30);
  readonly isQueueLocked = signal(false);
  readonly pendingConfirmAction = signal<'EXPAND' | 'LOCK' | null>(null);
  readonly tokensList = signal<
    Array<{ id: string; tokenNumber: number; patientName: string; status: string }>
  >([]);

  readonly doctorName = computed(() => {
    const raw = this.auth.currentUser()?.name || 'Doctor';
    return raw.startsWith('Dr.') ? raw : `Dr. ${raw}`;
  });

  readonly bookedTokens = computed(() => this.tokensList().length);
  readonly completedCount = computed(
    () => this.tokensList().filter(t => t.status === 'COMPLETED').length,
  );
  readonly upcoming = computed(() =>
    this.tokensList().filter(t => ['BOOKED', 'CALLED', 'SERVING', 'ON_HOLD'].includes(t.status)),
  );
  readonly waitingCount = computed(() => this.upcoming().length);
  readonly currentPatient = computed(() => this.upcoming()[0] ?? null);
  readonly avgMinutesPerPatient = signal(10);
  readonly capacityPercentage = computed(() => {
    const limit = this.capacityLimit() || 1;
    return Math.min(100, Math.round((this.bookedTokens() / limit) * 100));
  });

  ngOnInit(): void {
    this.loadSession();
    merge(
      interval(30_000),
      this.socket.onStateUpdated$,
      this.socket.onTokenCalled$,
      this.socket.onTokenServing$,
      this.socket.onTokenCompleted$,
    )
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => {
        if (this.activeSessionId()) {
          this.loadTokens(this.activeSessionId());
        } else {
          this.loadSession();
        }
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  loadSession(): void {
    const user = this.auth.currentUser();
    this.auth.getActiveSessions({ clinicId: user?.clinicId || undefined }).subscribe({
      next: res => {
        const list = (res.data ?? []) as Array<Record<string, unknown>>;
        this.todaySessions.set(list);
        const session = list.find(s => String(s['id'] || '') === this.activeSessionId()) ?? list[0];
        if (!session) return;
        this.selectSession(session);
      },
    });
  }

  selectSession(session: Record<string, unknown>): void {
    const id = String(session['id'] || '');
    if (!id) return;
    this.activeSessionId.set(id);
    if (session['sessionType']) {
      this.activeShift.set(String(session['sessionType']));
    }
    if (session['tokenCapacity']) {
      this.capacityLimit.set(Number(session['tokenCapacity']));
    }
    const clinic = session['clinic'] as { name?: string } | undefined;
    if (clinic?.name) this.clinicName.set(clinic.name);
    this.socket.joinSession(id);
    this.loadTokens(id);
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

  loadTokens(sessionId: string): void {
    this.tokens.getSessionTokens(sessionId).subscribe({
      next: res => {
        const list = (Array.isArray(res?.data) ? res.data : (res?.data?.tokens ?? [])) as Array<
          Record<string, unknown>
        >;
        this.tokensList.set(
          list.map(t => ({
            id: String(t['id'] || ''),
            tokenNumber: Number(t['tokenNumber'] || 0),
            patientName: String(t['patientName'] || 'Patient'),
            status: String(t['status'] || 'BOOKED'),
          })),
        );
      },
    });
  }

  confirmPendingAction(): void {
    const action = this.pendingConfirmAction();
    if (action === 'EXPAND') {
      this.capacityLimit.update(c => c + 5);
    } else if (action === 'LOCK') {
      this.isQueueLocked.update(v => !v);
    }
    this.pendingConfirmAction.set(null);
  }

  launchQueue(): void {
    void this.router.navigate(['/doctor/queue'], {
      queryParams: { sessionId: this.activeSessionId() },
    });
  }

  openSchedule(): void {
    void this.router.navigate(['/doctor/schedule']);
  }

  openNewSession(): void {
    void this.router.navigate(['/sessions/new']);
  }
}
