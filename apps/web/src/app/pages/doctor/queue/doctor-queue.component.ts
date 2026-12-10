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
import { Subject, interval, merge, takeUntil } from 'rxjs';
import { AuthService, QueueSocketService, TokensService } from '@medical-proj/shared-data-access';
import { ThemeService, StatusBadgeComponent } from '@medical-proj/shared-ui';
import { DoctorStatusSelectComponent } from '../../../shared/components/doctor-status-select/doctor-status-select.component';

export type DoctorStatus = 'OPD_STARTED' | 'LUNCH_BREAK' | 'ON_ROUNDS' | 'EMERGENCY_DUTY';

export interface ServingPatient {
  id?: string;
  tokenNumber: number;
  name: string;
  age: number;
  gender: string;
  phone: string;
  reason: string;
  vitals: {
    weight: string;
    height: string;
    bp: string;
    sugar: string;
    temp: string;
    spo2: string;
    pulse: string;
  };
  allergies: string;
  bloodGroup: string;
}

export interface WaitingPatient {
  id?: string;
  tokenNumber: number;
  name: string;
  age: number;
  gender: string;
  phone?: string;
  reason: string;
  status: 'WAITING' | 'HELD';
}

const EMPTY_PATIENT: ServingPatient = {
  tokenNumber: 0,
  name: '',
  age: 0,
  gender: '',
  phone: '',
  reason: '',
  vitals: {
    weight: '-',
    height: '-',
    bp: '-',
    sugar: '-',
    temp: '-',
    spo2: '-',
    pulse: '-',
  },
  allergies: '',
  bloodGroup: '',
};

@Component({
  selector: 'med-doctor-queue',
  imports: [CommonModule, StatusBadgeComponent, DoctorStatusSelectComponent],
  templateUrl: './doctor-queue.component.html',
  styleUrl: './doctor-queue.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DoctorQueueComponent implements OnInit, OnDestroy {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly auth = inject(AuthService);
  private readonly tokens = inject(TokensService);
  private readonly socketService = inject(QueueSocketService);
  readonly theme = inject(ThemeService);

  private readonly destroy$ = new Subject<void>();

  readonly doctorName = signal<string>('');
  readonly roomNumber = signal<string>('');
  readonly doctorStatus = signal<DoctorStatus>('OPD_STARTED');
  readonly showVitals = signal<boolean>(false);
  readonly completedCount = signal<number>(0);

  // Active Session Header Metadata
  readonly sessionId = signal<string>('');
  readonly sessionTitle = signal<string>('');
  readonly sessionTime = signal<string>('');

  // Active Patient in Room
  readonly currentPatient = signal<ServingPatient>({ ...EMPTY_PATIENT });

  // Upcoming Waiting Line
  readonly waitingLine = signal<WaitingPatient[]>([]);

  // Held / Skipped Tray (Pushed 5)
  readonly heldList = signal<WaitingPatient[]>([]);

  // Shift Time Remaining Flag (for Tea Break vs Done for Session)
  readonly isOpdTimeRemaining = signal<boolean>(true);
  readonly isQueueCompleted = computed(
    () => this.waitingLine().length === 0 && !this.currentPatient().tokenNumber,
  );

  // Consultation Timer
  readonly minutesElapsed = signal<number>(0);

  // 10-Minute Auto-Lock Rule: Absent button locks after 10m
  readonly isAbsentLocked = computed(() => this.minutesElapsed() >= 10);

  ngOnInit(): void {
    this.loadQueueData();

    interval(30_000)
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => this.loadQueueData());

    merge(
      this.socketService.onStateUpdated$,
      this.socketService.onTokenCalled$,
      this.socketService.onTokenServing$,
      this.socketService.onTokenCompleted$,
      this.socketService.onTokenHeld$,
      this.socketService.onReconnected$,
    )
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => this.loadQueueData());
  }

  ngOnDestroy(): void {
    this.socketService.leaveSession();
    this.destroy$.next();
    this.destroy$.complete();
  }

  loadQueueData(): void {
    const user = this.auth.currentUser();
    if (user?.name) {
      this.doctorName.set(user.name);
    }

    const querySessionId = this.route.snapshot.queryParamMap.get('sessionId');
    if (querySessionId) {
      this.socketService.joinSession(querySessionId);
      this.loadSessionTokens(querySessionId);
    }

    const today = new Date().toISOString().slice(0, 10);
    this.auth
      .getActiveSessions({
        ...(user?.clinicId ? { clinicId: user.clinicId } : {}),
        date: today,
      })
      .subscribe({
        next: res => {
          const sessions = (res?.data ?? []) as Array<Record<string, unknown>>;
          const matched = querySessionId
            ? sessions.find(s => s['id'] === querySessionId)
            : (sessions.find(s => {
                const doc = s['doctor'] as { userId?: string; user?: { id?: string } } | undefined;
                return doc?.userId === user?.id || doc?.user?.id === user?.id;
              }) ?? sessions[0]);

          if (matched) {
            const id = String(matched['id'] ?? '');
            const doctorId = String(matched['doctorId'] ?? '');
            const type = String(matched['sessionType'] ?? 'OPD');
            const status = String(matched['status'] ?? 'OPD_STARTED') as DoctorStatus;
            const doctor = matched['doctor'] as
              { id?: string; roomNumber?: string; user?: { name?: string } } | undefined;
            const startTime = matched['startTime'] ? String(matched['startTime']) : '';
            const endTime = matched['endTime'] ? String(matched['endTime']) : '';
            const dateStr = matched['date'] ? String(matched['date']).slice(0, 10) : today;

            this.sessionId.set(id);
            if (id) this.socketService.joinSession(id);
            const resolvedDocId = doctorId || doctor?.id || '';
            if (resolvedDocId && typeof this.socketService.joinDoctor === 'function') {
              this.socketService.joinDoctor(resolvedDocId);
            }

            this.sessionTitle.set(`${type} OPD Session`);
            this.sessionTime.set(
              startTime && endTime ? `${dateStr} • ${startTime} – ${endTime}` : dateStr,
            );
            if (doctor?.user?.name) this.doctorName.set(doctor.user.name);
            if (doctor?.roomNumber) this.roomNumber.set(doctor.roomNumber);
            if (
              status === 'OPD_STARTED' ||
              status === 'LUNCH_BREAK' ||
              status === 'ON_ROUNDS' ||
              status === 'EMERGENCY_DUTY'
            ) {
              this.doctorStatus.set(status);
            }

            if (id && !querySessionId) {
              this.loadSessionTokens(id);
            }
          }
        },
      });
  }

  private loadSessionTokens(sessionId: string): void {
    this.tokens.getSessionTokens(sessionId).subscribe({
      next: res => {
        const list = (Array.isArray(res?.data) ? res.data : (res?.data?.tokens ?? [])) as Array<
          Record<string, unknown>
        >;
        if (!Array.isArray(list)) return;

        const completed = list.filter(t => t['status'] === 'COMPLETED').length;
        this.completedCount.set(completed);

        const active = list.find(
          t =>
            t['status'] === 'SERVING' || t['status'] === 'IN_PROGRESS' || t['status'] === 'CALLED',
        );
        if (active) {
          this.currentPatient.set(this.mapServingPatient(active));
        } else {
          this.currentPatient.set({ ...EMPTY_PATIENT });
        }

        const waiting = list
          .filter(t => t['status'] === 'WAITING' || t['status'] === 'BOOKED')
          .map(t => this.mapWaitingPatient(t, 'WAITING'));
        this.waitingLine.set(waiting);

        const held = list
          .filter(
            t => t['status'] === 'ON_HOLD' || t['status'] === 'HELD' || t['status'] === 'ABSENT',
          )
          .map(t => this.mapWaitingPatient(t, 'HELD'));
        this.heldList.set(held);
      },
    });
  }

  private mapServingPatient(t: Record<string, unknown>): ServingPatient {
    const patient = (t['patient'] ?? {}) as Record<string, unknown>;
    return {
      id: String(t['id'] ?? ''),
      tokenNumber: Number(t['tokenNumber'] ?? 0),
      name: String(t['patientName'] ?? patient['name'] ?? ''),
      age: Number(t['patientAge'] ?? 0),
      gender: String(t['patientGender'] ?? ''),
      phone: String(t['patientPhone'] ?? patient['phone'] ?? ''),
      reason: String(t['reason'] ?? 'OPD Consultation'),
      vitals: {
        weight: t['weightKg'] ? `${t['weightKg']} kg` : '-',
        height: '-',
        bp: t['bpSystolic'] && t['bpDiastolic'] ? `${t['bpSystolic']}/${t['bpDiastolic']}` : '-',
        sugar: '-',
        temp: t['tempFahrenheit'] ? `${t['tempFahrenheit']}°F` : '-',
        spo2: t['spo2'] ? `${t['spo2']}%` : '-',
        pulse: t['pulse'] ? `${t['pulse']} bpm` : '-',
      },
      allergies: 'NKDA',
      bloodGroup: '-',
    };
  }

  private mapWaitingPatient(
    t: Record<string, unknown>,
    status: 'WAITING' | 'HELD',
  ): WaitingPatient {
    const patient = (t['patient'] ?? {}) as Record<string, unknown>;
    return {
      id: String(t['id'] ?? ''),
      tokenNumber: Number(t['tokenNumber'] ?? 0),
      name: String(t['patientName'] ?? patient['name'] ?? ''),
      age: Number(t['patientAge'] ?? 0),
      gender: String(t['patientGender'] ?? ''),
      phone: String(t['patientPhone'] ?? patient['phone'] ?? ''),
      reason: String(t['reason'] ?? 'OPD Consultation'),
      status,
    };
  }

  toggleVitals(): void {
    this.showVitals.update(v => !v);
  }

  setStatus(status: DoctorStatus): void {
    this.doctorStatus.set(status);
  }

  /**
   * Action 1: Done & Next ➔ (Completes current patient & calls next)
   */
  doneAndNext(): void {
    const sessId = this.sessionId();
    const prevToken = this.currentPatient().tokenNumber;
    const nextList = [...this.waitingLine()];
    if (prevToken) {
      this.completedCount.update(c => c + 1);
    }

    const nextPatient = nextList.shift();
    if (!nextPatient) {
      this.currentPatient.set({ ...EMPTY_PATIENT });
      this.minutesElapsed.set(0);
      if (sessId && prevToken && typeof this.tokens.completeQueueCheckup === 'function') {
        this.tokens.completeQueueCheckup(sessId, prevToken).subscribe();
      }
      return;
    }

    this.waitingLine.set(nextList);

    // Promote next patient to room
    this.currentPatient.set({
      id: nextPatient.id,
      tokenNumber: nextPatient.tokenNumber,
      name: nextPatient.name,
      age: nextPatient.age,
      gender: nextPatient.gender,
      phone: nextPatient.phone ?? '',
      reason: nextPatient.reason,
      vitals: { ...EMPTY_PATIENT.vitals },
      allergies: '',
      bloodGroup: '-',
    });

    this.minutesElapsed.set(0);

    if (sessId && typeof this.tokens.callQueueToken === 'function') {
      const callNext = () => {
        this.tokens.callQueueToken(sessId, nextPatient.tokenNumber).subscribe({
          next: () => {
            if (typeof this.tokens.startQueueCheckup === 'function') {
              this.tokens.startQueueCheckup(sessId, nextPatient.tokenNumber).subscribe();
            }
          },
        });
      };

      if (prevToken && typeof this.tokens.completeQueueCheckup === 'function') {
        this.tokens.completeQueueCheckup(sessId, prevToken).subscribe({
          next: () => callNext(),
        });
      } else {
        callNext();
      }
    }
  }

  /**
   * Action 2: Absent (Push 5) ➔ Pushes absent patient 5 spots down
   */
  absentPush5(): void {
    const sessId = this.sessionId();
    const current = this.currentPatient();
    const list = [...this.waitingLine()];

    // Create held record
    const skipped: WaitingPatient = {
      id: current.id,
      tokenNumber: current.tokenNumber,
      name: current.name,
      age: current.age,
      gender: current.gender,
      phone: current.phone,
      reason: current.reason,
      status: 'HELD',
    };

    // Insert 5 spots back in line or at end
    const insertIndex = Math.min(list.length, 4);
    list.splice(insertIndex, 0, skipped);

    this.waitingLine.set(list);
    this.heldList.update(h => [...h, skipped]);

    if (sessId && current.tokenNumber && typeof this.tokens.holdQueueToken === 'function') {
      this.tokens.holdQueueToken(sessId, current.tokenNumber).subscribe();
    }

    // Advance to next patient
    const nextList = [...this.waitingLine()];
    const nextPatient = nextList.shift();
    if (!nextPatient) {
      this.currentPatient.set({ ...EMPTY_PATIENT });
      this.minutesElapsed.set(0);
      return;
    }
    this.waitingLine.set(nextList);
    this.currentPatient.set({
      id: nextPatient.id,
      tokenNumber: nextPatient.tokenNumber,
      name: nextPatient.name,
      age: nextPatient.age,
      gender: nextPatient.gender,
      phone: nextPatient.phone ?? '',
      reason: nextPatient.reason,
      vitals: { ...EMPTY_PATIENT.vitals },
      allergies: '',
      bloodGroup: '-',
    });
    this.minutesElapsed.set(0);

    if (sessId && typeof this.tokens.callQueueToken === 'function') {
      this.tokens.callQueueToken(sessId, nextPatient.tokenNumber).subscribe({
        next: () => {
          if (typeof this.tokens.startQueueCheckup === 'function') {
            this.tokens.startQueueCheckup(sessId, nextPatient.tokenNumber).subscribe();
          }
        },
      });
    }
  }

  recallHeld(token: WaitingPatient): void {
    // Remove from held list and put immediately in front
    this.heldList.update(h => h.filter(p => p.tokenNumber !== token.tokenNumber));
    this.waitingLine.update(w => [token, ...w.filter(p => p.tokenNumber !== token.tokenNumber)]);
  }

  goBack(): void {
    this.router.navigate(['/doctor/dashboard']);
  }
}
