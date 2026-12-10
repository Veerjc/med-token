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
import { DiscoveryService, TokensService } from '@medical-proj/shared-data-access';
import { ThemeService, StatusBadgeComponent } from '@medical-proj/shared-ui';

export interface DoctorSession {
  id: string;
  sessionType: 'MORNING' | 'AFTERNOON' | 'EVENING' | 'NIGHT' | string;
  startTime: string;
  endTime: string;
  status: string;
  bookedCount: number;
  maxCapacity: number;
}

const SESSION_META: Record<string, { icon: string; label: string }> = {
  MORNING: { icon: '☀️', label: 'Morning Shift' },
  AFTERNOON: { icon: '🌤️', label: 'Afternoon Shift' },
  EVENING: { icon: '🌅', label: 'Evening Shift' },
  NIGHT: { icon: '🌙', label: 'Night Shift' },
};

@Component({
  selector: 'med-patient-booking',
  imports: [CommonModule, FormsModule, StatusBadgeComponent],
  templateUrl: './patient-booking.component.html',
  styleUrl: './patient-booking.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PatientBookingComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly discovery = inject(DiscoveryService);
  private readonly tokens = inject(TokensService);
  readonly theme = inject(ThemeService);

  // State Signals
  readonly isLoading = signal<boolean>(true);
  readonly isSubmitting = signal<boolean>(false);
  readonly errorMessage = signal<string | null>(null);

  // Clinic & Doctor Metadata (populated from DiscoveryService)
  readonly clinicName = signal<string>('');
  readonly clinicAddress = signal<string>('');
  readonly doctorName = signal<string>('');
  readonly doctorSpecialty = signal<string>('');
  readonly roomNumber = signal<string>('');
  readonly consultationFee = signal<number>(0);
  readonly platformFee = signal<number>(0);

  // Sessions
  readonly sessions = signal<DoctorSession[]>([]);
  readonly selectedSessionId = signal<string>('');

  // Form Inputs
  readonly phone = signal<string>('');
  readonly patientName = signal<string>('');
  readonly showBreakdown = signal<boolean>(false);

  // Computed Totals
  readonly totalFee = computed(
    () => Number(this.consultationFee() || 0) + Number(this.platformFee() || 0),
  );

  readonly isFormValid = computed(() => {
    const rawPhone = this.phone().replace(/\D/g, '');
    return rawPhone.length === 10 && !!this.selectedSessionId();
  });

  ngOnInit(): void {
    const slug = this.route.snapshot.paramMap.get('slug') || '';
    if (!slug) {
      this.isLoading.set(false);
      this.errorMessage.set('Invalid booking link.');
      return;
    }
    this.loadClinicData(slug);
  }

  loadClinicData(slug: string): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);
    this.discovery.resolveClinicQr(slug).subscribe({
      next: res => {
        if (res.data) {
          this.clinicName.set(res.data.name || this.clinicName());
          this.clinicAddress.set(res.data.address || this.clinicAddress());
          const matchedId = res.data.matchedDoctorId;
          const doctor =
            (matchedId && res.data.doctors?.find((d: { id: string }) => d.id === matchedId)) ||
            res.data.doctors?.[0];
          if (doctor) {
            const rawName = doctor.user?.name || doctor.name || 'Attending Doctor';
            this.doctorName.set(rawName.startsWith('Dr.') ? rawName : `Dr. ${rawName}`);
            this.doctorSpecialty.set(doctor.department?.name || doctor.specialty || 'General OPD');
            this.roomNumber.set(doctor.roomNumber || 'Room 1');
            this.consultationFee.set(Number(doctor.consultationFee) || 500);
            if (doctor.sessions?.length) {
              this.sessions.set(doctor.sessions);
              this.selectedSessionId.set(doctor.sessions[0].id);
            }
          }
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
              const rawName = doctor.user?.name || doctor.name || 'Attending Doctor';
              this.doctorName.set(rawName.startsWith('Dr.') ? rawName : `Dr. ${rawName}`);
              this.doctorSpecialty.set(
                doctor.department?.name || doctor.specialty || 'General OPD',
              );
              this.roomNumber.set(doctor.roomNumber || 'Room 1');
              this.consultationFee.set(Number(doctor.consultationFee) || 500);
              if (doctor.sessions?.length) {
                this.sessions.set(doctor.sessions);
                this.selectedSessionId.set(doctor.sessions[0].id);
              }
            } else {
              this.errorMessage.set('Unable to load booking details for this clinic or doctor.');
            }
            this.isLoading.set(false);
          },
          error: () => {
            this.errorMessage.set('Unable to load booking details. Please verify the link.');
            this.isLoading.set(false);
          },
        });
      },
    });
  }

  selectSession(id: string): void {
    this.selectedSessionId.set(id);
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

    this.tokens
      .bookToken({
        sessionId: this.selectedSessionId(),
        patientPhone: formattedPhone,
        patientName: this.patientName().trim() || 'Walk-in Patient',
      })
      .subscribe({
        next: res => {
          this.isSubmitting.set(false);
          const trackingId =
            res.data?.universalTrackingId ||
            res.data?.trackingId ||
            res.data?.token?.universalTrackingId;
          if (!trackingId) {
            this.errorMessage.set('Booking succeeded but tracking ID was not returned.');
            return;
          }
          this.router.navigate(['/track', trackingId]);
        },
        error: err => {
          this.isSubmitting.set(false);
          this.errorMessage.set(err?.error?.message || 'Booking failed. Please try again.');
        },
      });
  }
}
