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
import { ActivatedRoute, Router } from '@angular/router';
import { IonContent, IonSpinner } from '@ionic/angular';
import { AuthService, DiscoveryService, TokensService } from '@medical-proj/shared-data-access';
import {
  getSessionTimingState,
  SessionTimingState,
  StatusBadgeComponent,
} from '@medical-proj/shared-ui';

export interface MobileDoctorSession {
  id: string;
  sessionType: string;
  startTime: string;
  endTime: string;
  status?: string;
}

const SESSION_META: Record<string, { icon: string; label: string }> = {
  MORNING: { icon: '☀️', label: 'Morning Shift' },
  AFTERNOON: { icon: '🌤️', label: 'Afternoon Shift' },
  EVENING: { icon: '🌅', label: 'Evening Shift' },
  NIGHT: { icon: '🌙', label: 'Night Shift' },
};

@Component({
  selector: 'app-mobile-patient-booking',
  standalone: true,
  imports: [CommonModule, FormsModule, IonContent, IonSpinner, StatusBadgeComponent],
  templateUrl: './booking.page.html',
  styleUrl: './booking.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MobilePatientBookingPage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly discovery = inject(DiscoveryService);
  private readonly tokensService = inject(TokensService);
  private readonly authService = inject(AuthService);

  readonly isLoading = signal(true);
  readonly isSubmitting = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly clinicName = signal('');
  readonly clinicAddress = signal('');
  readonly doctorName = signal('');
  readonly doctorSpecialty = signal('');
  readonly roomNumber = signal('');
  readonly consultationFee = signal(0);
  readonly platformFee = signal(0);

  readonly sessions = signal<MobileDoctorSession[]>([]);
  readonly selectedSessionId = signal('');

  readonly phone = signal('');
  readonly isPhoneLocked = signal(false);
  readonly patientName = signal('');
  readonly showBreakdown = signal(false);

  readonly totalFee = computed(
    () => Number(this.consultationFee() || 0) + Number(this.platformFee() || 0),
  );

  readonly isFormValid = computed(() => {
    const digits = this.phone().replace(/\D/g, '');
    return digits.length === 10 && !!this.selectedSessionId();
  });

  ngOnInit(): void {
    const user = this.authService.currentUser();
    const digits = (user?.phone || '').replace(/\D/g, '').slice(-10);
    if (digits.length === 10) {
      this.phone.set(digits);
      this.isPhoneLocked.set(true);
    }
    if (user?.name && !this.patientName()) {
      this.patientName.set(user.name);
    }
    if (user?.name) {
      this.patientName.set(user.name);
    }

    const slug = this.route.snapshot.paramMap.get('slug') || '';
    if (!slug) {
      this.isLoading.set(false);
      this.errorMessage.set('Invalid booking link.');
      return;
    }
    this.loadDetails(slug);
  }

  loadDetails(slug: string): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);
    this.discovery.resolveClinicQr(slug).subscribe({
      next: res => {
        const matchedId = res.data?.matchedDoctorId;
        const doctor =
          (matchedId && res.data?.doctors?.find((d: { id: string }) => d.id === matchedId)) ||
          res.data?.doctors?.[0];
        if (doctor) {
          this.clinicName.set(res.data?.name || '');
          this.clinicAddress.set(res.data?.address || '');
          this.applyDoctor(doctor);
        }
        this.isLoading.set(false);
      },
      error: () => {
        this.discovery.getDoctorById(slug).subscribe({
          next: docRes => {
            const doctor = docRes?.data;
            if (doctor) {
              this.clinicName.set(doctor.clinic?.name || 'OPD Clinic');
              this.clinicAddress.set(doctor.clinic?.address || '');
              this.applyDoctor(doctor);
            } else {
              this.errorMessage.set('Unable to load booking details.');
            }
            this.isLoading.set(false);
          },
          error: () => {
            this.errorMessage.set('Unable to load booking details.');
            this.isLoading.set(false);
          },
        });
      },
    });
  }

  private applyDoctor(doctor: Record<string, unknown>): void {
    const user = doctor['user'] as { name?: string } | undefined;
    const dept = doctor['department'] as { name?: string } | undefined;
    const rawName = String(user?.name || doctor['name'] || 'Attending Doctor');
    this.doctorName.set(rawName.startsWith('Dr.') ? rawName : `Dr. ${rawName}`);
    this.doctorSpecialty.set(String(dept?.name || doctor['specialty'] || 'General OPD'));
    this.roomNumber.set(String(doctor['roomNumber'] || 'Room 1'));
    this.consultationFee.set(Number(doctor['consultationFee']) || 500);
    const rawList = (doctor['sessions'] as MobileDoctorSession[]) ?? [];
    const rank: Record<SessionTimingState, number> = { LIVE: 0, UPCOMING: 1, ENDED: 2 };
    const list = [...rawList].sort((a, b) => {
      const rDiff = rank[this.getTimingState(a)] - rank[this.getTimingState(b)];
      if (rDiff !== 0) return rDiff;
      return (a.startTime || '').localeCompare(b.startTime || '');
    });
    this.sessions.set(list);
    const firstActive = list.find(s => this.getTimingState(s) !== 'ENDED');
    this.selectedSessionId.set(firstActive?.id ?? '');
  }

  getTimingState(sess: MobileDoctorSession): SessionTimingState {
    return getSessionTimingState(sess.startTime, sess.endTime, sess.status);
  }

  getSessionIcon(sessionType: string): string {
    return SESSION_META[sessionType?.toUpperCase()]?.icon ?? '🌅';
  }

  getSessionLabel(sessionType: string): string {
    return SESSION_META[sessionType?.toUpperCase()]?.label ?? `${sessionType} Shift`;
  }

  toggleBreakdown(): void {
    this.showBreakdown.update(v => !v);
  }

  submitBooking(): void {
    if (!this.isFormValid() || this.isSubmitting()) return;
    this.isSubmitting.set(true);
    this.errorMessage.set(null);

    const formattedPhone = `+91${this.phone().replace(/\D/g, '')}`;
    this.tokensService
      .bookToken({
        sessionId: this.selectedSessionId(),
        patientPhone: formattedPhone,
        patientName: this.patientName().trim() || 'Patient',
      })
      .subscribe({
        next: res => {
          this.isSubmitting.set(false);
          const trackingId =
            res.data?.universalTrackingId ||
            res.data?.trackingId ||
            res.data?.token?.universalTrackingId;
          if (!trackingId) {
            this.errorMessage.set('Booking succeeded, but tracking ID was missing.');
            return;
          }
          void this.router.navigate(['/track', trackingId]);
        },
        error: err => {
          this.errorMessage.set(err?.error?.message || 'Unable to book token. Please try again.');
          this.isSubmitting.set(false);
        },
      });
  }
}
