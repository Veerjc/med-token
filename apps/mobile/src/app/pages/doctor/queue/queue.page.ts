import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { IonContent } from '@ionic/angular';
import { AuthService, TokensService } from '@medical-proj/shared-data-access';
import { StatusBadgeComponent } from '@medical-proj/shared-ui';
import {
  DoctorOperationalStatus,
  MobileDoctorStatusSelectComponent,
} from '../../../shared/components/doctor-status-select/doctor-status-select.component';

@Component({
  selector: 'app-mobile-doctor-queue',
  standalone: true,
  imports: [CommonModule, IonContent, StatusBadgeComponent, MobileDoctorStatusSelectComponent],
  templateUrl: './queue.page.html',
  styleUrl: './queue.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MobileDoctorQueuePage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly auth = inject(AuthService);
  private readonly tokens = inject(TokensService);

  readonly doctorStatus = signal<DoctorOperationalStatus>('OPD_STARTED');
  readonly sessionId = signal('');
  readonly sessionTitle = signal('');
  readonly sessionTime = signal('');
  readonly roomNumber = signal('Room 1');
  readonly showVitals = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly list = signal<
    Array<{
      id: string;
      tokenNumber: number;
      patientName: string;
      patientPhone?: string;
      status: string;
    }>
  >([]);

  readonly doctorName = computed(() => {
    const raw = this.auth.currentUser()?.name || 'Doctor';
    return raw.startsWith('Dr.') ? raw : `Dr. ${raw}`;
  });

  readonly serving = computed(
    () => this.list().find(t => t.status === 'SERVING' || t.status === 'CALLED') ?? null,
  );
  readonly waiting = computed(() =>
    this.list().filter(t => t.status === 'BOOKED' || t.status === 'ON_HOLD'),
  );
  readonly completedCount = computed(
    () => this.list().filter(t => t.status === 'COMPLETED').length,
  );

  ngOnInit(): void {
    const paramSess = this.route.snapshot.queryParamMap.get('sessionId') || '';
    if (paramSess) {
      this.sessionId.set(paramSess);
      this.loadTokens(paramSess);
    } else {
      this.auth.getActiveSessions().subscribe({
        next: res => {
          const s = res.data?.[0];
          if (s?.['id']) {
            const id = String(s['id']);
            this.sessionId.set(id);
            this.sessionTitle.set(String(s['sessionType'] || 'OPD Session'));
            this.sessionTime.set(String(s['date'] || 'Today').slice(0, 10));
            this.loadTokens(id);
          }
        },
      });
    }
  }

  loadTokens(sessionId: string): void {
    this.tokens.getSessionTokens(sessionId).subscribe({
      next: res => {
        const raw = (Array.isArray(res?.data) ? res.data : (res?.data?.tokens ?? [])) as Array<
          Record<string, unknown>
        >;
        this.list.set(
          raw.map(t => ({
            id: String(t['id'] || ''),
            tokenNumber: Number(t['tokenNumber'] || 0),
            patientName: String(t['patientName'] || 'Patient'),
            patientPhone: t['patientPhone'] ? String(t['patientPhone']) : undefined,
            status: String(t['status'] || 'BOOKED'),
          })),
        );
      },
      error: () => this.errorMessage.set('Unable to load session tokens.'),
    });
  }

  callNext(): void {
    const next = this.waiting()[0];
    if (!next || !this.sessionId()) return;
    this.tokens.callQueueToken(this.sessionId(), next.tokenNumber).subscribe({
      next: () => this.loadTokens(this.sessionId()),
      error: () => this.errorMessage.set('Failed to call next token.'),
    });
  }

  completeAndNext(): void {
    const active = this.serving();
    if (!active || !this.sessionId()) return;
    this.tokens.completeQueueCheckup(this.sessionId(), active.tokenNumber).subscribe({
      next: () => {
        this.loadTokens(this.sessionId());
        this.callNext();
      },
      error: () => this.errorMessage.set('Failed to complete checkup.'),
    });
  }

  holdCurrent(): void {
    const active = this.serving();
    if (!active || !this.sessionId()) return;
    this.tokens.holdQueueToken(this.sessionId(), active.tokenNumber).subscribe({
      next: () => this.loadTokens(this.sessionId()),
      error: () => this.errorMessage.set('Failed to hold token.'),
    });
  }
}
