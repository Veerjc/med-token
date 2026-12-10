import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { AuthService } from '@medical-proj/shared-data-access';
import { ThemeService, StatusBadgeComponent } from '@medical-proj/shared-ui';

export interface PastConsultation {
  id: string;
  tokenCode: string;
  date: string;
  doctorName: string;
  doctorSlug: string;
  specialty: string;
  clinicName: string;
  status: 'COMPLETED' | 'REFUNDED';
  medicationSummary?: string;
  refundAmount?: number;
}

@Component({
  selector: 'med-patient-wallet',
  imports: [CommonModule, StatusBadgeComponent],
  templateUrl: './patient-wallet.component.html',
  styleUrl: './patient-wallet.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PatientWalletComponent {
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);
  readonly theme = inject(ThemeService);

  // Patient Profile
  readonly patientName = computed(() => this.auth.currentUser()?.name || 'Patient');
  readonly patientPhone = computed(() => this.auth.currentUser()?.phone || '');
  readonly walletBalance = signal<number>(0);

  // Active Token (null if no active session today)
  readonly activeToken = signal<{
    tokenNumber: number;
    trackingId: string;
    doctorName: string;
    specialty: string;
    clinicName: string;
    servingToken: number;
    tokensAhead: number;
    estimatedWaitMins: string;
  } | null>(null);

  // History Filter
  readonly activeFilter = signal<'ALL' | 'PRESCRIPTIONS' | 'REFUNDS'>('ALL');

  // Past Consultations (populated from API)
  readonly consultations = signal<PastConsultation[]>([]);

  readonly filteredConsultations = computed(() => {
    const f = this.activeFilter();
    const list = this.consultations();

    if (f === 'PRESCRIPTIONS') {
      return list.filter(c => c.status === 'COMPLETED');
    }
    if (f === 'REFUNDS') {
      return list.filter(c => c.status === 'REFUNDED');
    }
    return list;
  });

  setFilter(filter: 'ALL' | 'PRESCRIPTIONS' | 'REFUNDS'): void {
    this.activeFilter.set(filter);
  }

  trackLiveToken(trackingId: string): void {
    this.router.navigate(['/track', trackingId]);
  }

  bookDoctor(slug?: string): void {
    if (slug) {
      this.router.navigate(['/book', slug]);
    } else {
      this.router.navigate(['/search']);
    }
  }

  viewPrescription(tokenCode: string): void {
    this.router.navigate(['/rx', tokenCode]);
  }
}
