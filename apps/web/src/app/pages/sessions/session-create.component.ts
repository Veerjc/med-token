import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService, DiscoveryService } from '@medical-proj/shared-data-access';

type SessionTypeOption = 'MORNING' | 'AFTERNOON' | 'EVENING' | 'NIGHT';

interface ClinicOption {
  id: string;
  name: string;
  city?: string;
}

interface DoctorOption {
  id: string;
  name: string;
  specialty: string;
  clinicId?: string;
  clinicName?: string;
  phone?: string;
  email?: string;
  dailyTokenCap?: number;
}

export interface ActiveSessionSummary {
  id: string;
  sessionType: SessionTypeOption;
  status: string;
  tokenCapacity: number;
  date: string;
  doctor?: { id: string; user?: { name?: string } };
  _count?: { tokens?: number };
}

@Component({
  selector: 'med-session-create',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './session-create.component.html',
  styleUrl: './session-create.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SessionCreateComponent implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly discovery = inject(DiscoveryService);
  private readonly router = inject(Router);

  readonly currentUser = this.auth.currentUser;
  readonly userRole = computed(() => this.currentUser()?.role ?? 'GUEST');
  readonly isDoctorUser = computed(() => this.userRole() === 'DOCTOR');
  readonly canBatchGenerate = computed(() =>
    ['RECEPTIONIST', 'CLINIC_ADMIN', 'SUPER_ADMIN'].includes(this.userRole()),
  );

  readonly sessionTypes: Array<{ value: SessionTypeOption; label: string }> = [
    { value: 'MORNING', label: '🌅 Morning OPD' },
    { value: 'AFTERNOON', label: '☀️ Afternoon OPD' },
    { value: 'EVENING', label: '🌆 Evening OPD' },
    { value: 'NIGHT', label: '🌙 Night OPD' },
  ];
  readonly capacityPresets = [10, 20, 30, 40, 50, 100];

  readonly clinics = signal<ClinicOption[]>([]);
  readonly allDoctors = signal<DoctorOption[]>([]);
  readonly activeSessions = signal<ActiveSessionSummary[]>([]);

  readonly selectedClinicId = signal<string>('');
  readonly selectedDoctorId = signal<string>('');
  readonly date = signal<string>(new Date().toISOString().slice(0, 10));
  readonly sessionType = signal<SessionTypeOption>(this.detectDefaultShift());
  readonly tokenCapacity = signal<number>(40);
  readonly bookingCutoffAt = signal<string>('');

  readonly isLoading = signal<boolean>(true);
  readonly isSubmitting = signal<boolean>(false);
  readonly errorMessage = signal<string | null>(null);
  readonly successMessage = signal<string | null>(null);

  readonly filteredDoctors = computed(() => {
    const clinicId = this.selectedClinicId();
    const list = this.allDoctors();
    if (!clinicId) return list;
    const clinicName = this.clinics().find(c => c.id === clinicId)?.name;
    return list.filter(d => d.clinicId === clinicId || (clinicName && d.clinicName === clinicName));
  });

  readonly isClinicLocked = computed(
    () => !!this.currentUser()?.clinicId && this.userRole() !== 'SUPER_ADMIN',
  );

  readonly isDoctorLocked = computed(() => this.isDoctorUser() && !!this.selectedDoctorId());

  ngOnInit(): void {
    this.loadDirectoryAndPrepopulate();
  }

  private detectDefaultShift(): SessionTypeOption {
    const hour = new Date().getHours();
    if (hour < 12) return 'MORNING';
    if (hour < 16) return 'AFTERNOON';
    if (hour < 20) return 'EVENING';
    return 'NIGHT';
  }

  private loadDirectoryAndPrepopulate(): void {
    this.isLoading.set(true);
    const user = this.currentUser();

    this.auth.getMasterDirectory().subscribe({
      next: res => {
        const data = res?.data;
        const clinicList: ClinicOption[] = (data?.clinics ?? []).map(c => ({
          id: c.id,
          name: c.name,
          city: c.city,
        }));
        const doctorList: DoctorOption[] = (data?.doctors ?? []).map(d => ({
          id: d.id,
          name: d.name,
          specialty: d.specialty,
          clinicName: d.clinicName,
          phone: d.phone,
          email: d.email,
        }));

        this.clinics.set(clinicList);
        this.allDoctors.set(doctorList);

        const initialClinicId = user?.clinicId || clinicList[0]?.id || '';
        this.selectedClinicId.set(initialClinicId);

        this.preselectDoctorForClinic(initialClinicId, user?.phone, user?.email);

        if (initialClinicId) {
          this.loadActiveSessions(initialClinicId, this.date());
        }
        this.isLoading.set(false);
      },
      error: () => {
        if (user?.clinicId) {
          this.discovery.resolveClinicQr(user.clinicId).subscribe({
            next: clinicRes => {
              const c = clinicRes?.data;
              if (c) {
                this.clinics.set([{ id: c.id, name: c.name, city: c.city }]);
                this.selectedClinicId.set(c.id);
                const docs: DoctorOption[] = (c.doctors ?? []).map(
                  (d: {
                    id: string;
                    user?: { name?: string };
                    department?: { name?: string };
                    dailyTokenCap?: number;
                  }) => ({
                    id: d.id,
                    name: d.user?.name ?? 'Doctor',
                    specialty: d.department?.name ?? 'General OPD',
                    clinicId: c.id,
                    clinicName: c.name,
                    dailyTokenCap: d.dailyTokenCap,
                  }),
                );
                this.allDoctors.set(docs);
                this.preselectDoctorForClinic(c.id, user.phone, user.email);
                this.loadActiveSessions(c.id, this.date());
              }
              this.isLoading.set(false);
            },
            error: () => this.isLoading.set(false),
          });
        } else {
          this.isLoading.set(false);
        }
      },
    });
  }

  private preselectDoctorForClinic(
    clinicId: string,
    phone?: string | null,
    email?: string | null,
  ): void {
    if (!clinicId && this.allDoctors().length === 0) {
      this.selectedDoctorId.set('');
      return;
    }
    const clinicDocs = this.filteredDoctors();
    const matchedSelf = this.isDoctorUser()
      ? clinicDocs.find(d => (phone && d.phone === phone) || (email && d.email === email))
      : undefined;
    const chosen = matchedSelf ?? clinicDocs[0];
    if (chosen) {
      this.onDoctorChange(chosen.id);
    } else {
      this.selectedDoctorId.set('');
    }
  }

  onClinicChange(clinicId: string): void {
    this.selectedClinicId.set(clinicId);
    const user = this.currentUser();
    this.preselectDoctorForClinic(clinicId, user?.phone, user?.email);
    this.loadActiveSessions(clinicId, this.date());
  }

  onDoctorChange(doctorId: string): void {
    this.selectedDoctorId.set(doctorId);
    if (!doctorId) return;

    this.discovery.getDoctorById(doctorId).subscribe({
      next: res => {
        const doc = res?.data;
        if (!doc) return;
        const matchingShift = (doc.schedules ?? []).find(
          (s: { sessionType: string; maxCapacity?: number }) =>
            s.sessionType === this.sessionType(),
        );
        const cap = matchingShift?.maxCapacity ?? doc.dailyTokenCap ?? 40;
        this.tokenCapacity.set(cap);
      },
    });
  }

  onDateOrShiftChange(): void {
    if (this.selectedClinicId()) {
      this.loadActiveSessions(this.selectedClinicId(), this.date());
    }
    if (this.selectedDoctorId()) {
      this.onDoctorChange(this.selectedDoctorId());
    }
  }

  loadActiveSessions(clinicId: string, date: string): void {
    this.auth.getActiveSessions({ clinicId, date }).subscribe({
      next: res => this.activeSessions.set((res?.data ?? []) as unknown as ActiveSessionSummary[]),
      error: () => this.activeSessions.set([]),
    });
  }

  submitSession(): void {
    if (!this.selectedClinicId() || !this.selectedDoctorId() || !this.date()) {
      this.errorMessage.set('Please select a Clinic, Doctor, and Date.');
      return;
    }

    this.isSubmitting.set(true);
    this.errorMessage.set(null);
    this.successMessage.set(null);

    this.auth
      .openSession({
        clinicId: this.selectedClinicId(),
        doctorId: this.selectedDoctorId(),
        date: this.date(),
        sessionType: this.sessionType(),
        tokenCapacity: Number(this.tokenCapacity()) || 40,
        ...(this.bookingCutoffAt().trim()
          ? { bookingCutoffAt: this.bookingCutoffAt().trim() }
          : {}),
      })
      .subscribe({
        next: res => {
          this.isSubmitting.set(false);
          this.successMessage.set(
            res?.message || `Opened ${this.sessionType()} session for ${this.date()}.`,
          );
          this.loadActiveSessions(this.selectedClinicId(), this.date());
        },
        error: err => {
          this.isSubmitting.set(false);
          this.errorMessage.set(err?.error?.message || 'Failed to open session.');
        },
      });
  }

  batchGenerateDaily(): void {
    const clinicId = this.selectedClinicId();
    if (!clinicId) return;

    this.isSubmitting.set(true);
    this.errorMessage.set(null);
    this.successMessage.set(null);

    this.auth.generateDailySessions(clinicId, this.date()).subscribe({
      next: res => {
        this.isSubmitting.set(false);
        this.successMessage.set(res?.message || 'Daily sessions generated from schedules.');
        this.loadActiveSessions(clinicId, this.date());
      },
      error: err => {
        this.isSubmitting.set(false);
        this.errorMessage.set(err?.error?.message || 'Failed to generate daily sessions.');
      },
    });
  }

  goBack(): void {
    if (this.isDoctorUser()) {
      this.router.navigate(['/doctor/dashboard']);
    } else if (this.userRole() === 'SUPER_ADMIN') {
      this.router.navigate(['/admin/directory']);
    } else {
      this.router.navigate(['/reception/roster']);
    }
  }
}
