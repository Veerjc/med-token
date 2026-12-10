import { Component, ChangeDetectionStrategy, signal, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { FormsModule } from '@angular/forms';

export type StandeeFormat = 'A5' | 'A4';

@Component({
  selector: 'med-clinic-setup-wizard',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './clinic-setup-wizard.component.html',
  styleUrl: './clinic-setup-wizard.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ClinicSetupWizardComponent {
  private readonly router = inject(Router);

  // 4-Step Progress
  readonly activeStep = signal<number>(1); // 1 to 4

  // Step 1: Clinic Facility Info
  readonly clinicName = signal<string>('');
  readonly clinicCity = signal<string>('');
  readonly clinicAddress = signal<string>('');
  readonly clinicSlug = signal<string>('');

  // Step 2: Doctor Profiles & Fees
  readonly doctorName = signal<string>('');
  readonly qualification = signal<string>('');
  readonly roomNumber = signal<string>('');

  readonly specialties = [
    '🫀 Cardiology',
    '👶 Pediatrics',
    '🩺 Gen Medicine',
    '🦴 Orthopedics',
    '🦷 Dental',
    '👁️ Ophthalmology',
  ];
  readonly selectedSpecialty = signal<string>('🫀 Cardiology');

  readonly feePresets = [300, 500, 800, 1000];
  readonly consultationFee = signal<number>(500);
  readonly platformFee = 15;

  readonly totalPatientFee = computed(() => {
    return this.consultationFee() + this.platformFee;
  });

  // Step 3: Timetable & Operating Shifts
  readonly daysOfWeek = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  readonly activeDays = signal<string[]>(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']);
  readonly morningShift = signal<boolean>(true);
  readonly eveningShift = signal<boolean>(true);
  readonly shiftCapacity = signal<number>(35);

  // Step 4: Physical Standee Kit
  readonly standeeFormat = signal<StandeeFormat>('A5');
  readonly isOrderPlaced = signal<boolean>(false);

  // Navigation methods
  nextStep(): void {
    if (this.activeStep() < 4) {
      this.activeStep.update(s => s + 1);
    }
  }

  prevStep(): void {
    if (this.activeStep() > 1) {
      this.activeStep.update(s => s - 1);
    }
  }

  setStep(step: number): void {
    this.activeStep.set(step);
  }

  // Step 2 handlers
  selectSpecialty(spec: string): void {
    this.selectedSpecialty.set(spec);
  }

  selectFee(fee: number): void {
    this.consultationFee.set(fee);
  }

  updateCustomFee(val: number): void {
    this.consultationFee.set(val || 0);
  }

  // Step 3 handlers
  toggleDay(day: string): void {
    this.activeDays.update(days =>
      days.includes(day) ? days.filter(d => d !== day) : [...days, day],
    );
  }

  adjustCapacity(delta: number): void {
    this.shiftCapacity.update(c => Math.max(5, c + delta));
  }

  // Step 4 handlers
  setStandeeFormat(format: StandeeFormat): void {
    this.standeeFormat.set(format);
  }

  downloadStandeePdf(): void {
    alert(
      `Generating high-resolution print-ready vector PDF for ${this.standeeFormat()} Acrylic Standee...`,
    );
  }

  orderPhysicalStandee(): void {
    this.isOrderPlaced.set(true);
    setTimeout(() => {
      alert('Acrylic Standee Kit order placed! Shipping tracking link sent via WhatsApp.');
    }, 300);
  }

  launchLiveFacility(): void {
    this.router.navigate(['/reception/roster']);
  }
}
