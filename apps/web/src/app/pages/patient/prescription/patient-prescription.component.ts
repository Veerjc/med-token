import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { ThemeService, StatusBadgeComponent } from '@medical-proj/shared-ui';

export interface PrescribedMedicine {
  id: string;
  name: string;
  dosage: string;
  form: 'Tab' | 'Cap' | 'Syr' | 'Inj';
  morning: number;
  afternoon: number;
  night: number;
  foodTiming: 'Before Food' | 'After Food' | 'With Food' | 'At Bedtime';
  durationDays: number;
  quantity: number;
}

@Component({
  selector: 'med-patient-prescription',
  standalone: true,
  imports: [CommonModule, StatusBadgeComponent],
  templateUrl: './patient-prescription.component.html',
  styleUrl: './patient-prescription.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PatientPrescriptionComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  readonly theme = inject(ThemeService);

  readonly tokenCode = signal<string>('');
  readonly clinicName = signal<string>('');
  readonly doctorName = signal<string>('');
  readonly doctorRegNo = signal<string>('');
  readonly doctorSpecialty = signal<string>('');
  readonly patientName = signal<string>('');
  readonly patientAge = signal<number>(0);
  readonly patientGender = signal<string>('');
  readonly visitDate = signal<string>('');
  readonly vitals = signal<{ bp: string; pulse: string; weight: string }>({
    bp: '-',
    pulse: '-',
    weight: '-',
  });

  readonly diagnosis = signal<string>('');

  readonly medicines = signal<PrescribedMedicine[]>([]);

  readonly labTests = signal<string[]>([]);

  readonly lifestyleAdvice = signal<string[]>([]);

  readonly followUpDate = signal<string>('Thursday, 02 Dec 2026 (In 7 Days)');

  ngOnInit(): void {
    const code = this.route.snapshot.paramMap.get('tokenCode');
    if (code) {
      this.tokenCode.set(code);
    }
  }

  goBack(): void {
    this.router.navigate(['/search']);
  }

  downloadPdf(): void {
    window.print();
  }

  shareOnWhatsApp(): void {
    const text = encodeURIComponent(
      `Hello, here is my MedToken Digital Prescription from ${this.doctorName()} at ${this.clinicName()}: ${window.location.href}`,
    );
    window.open(`https://api.whatsapp.com/send?text=${text}`, '_blank');
  }

  addToCalendar(): void {
    const title = encodeURIComponent(`Doctor Follow-up: ${this.doctorName()}`);
    const details = encodeURIComponent(`Follow-up consultation at ${this.clinicName()}`);
    window.open(
      `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&details=${details}`,
      '_blank',
    );
  }
}
