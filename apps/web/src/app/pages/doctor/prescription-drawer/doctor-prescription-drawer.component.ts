import { Component, ChangeDetectionStrategy, signal, computed, inject } from '@angular/core';

import { Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { PrescriptionItemDto, ConsultationNoteDto } from '@medical-proj/shared-models';
import { CommonModule } from '@angular/common';

export interface PatientVitalsSummary {
  tokenNumber: number;
  name: string;
  age: number;
  gender: string;
  bp: string;
  sugar: string;
  weight: string;
  allergies: string;
}

export interface AvailableMedicine {
  name: string;
  dosage: string;
  defaultTiming: string;
  defaultFood: string;
  defaultDuration: number;
}

@Component({
  selector: 'med-doctor-prescription-drawer',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './doctor-prescription-drawer.component.html',
  styleUrl: './doctor-prescription-drawer.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DoctorPrescriptionDrawerComponent {
  // Active Patient Context
  readonly patient = signal<PatientVitalsSummary>({
    tokenNumber: 0,
    name: '',
    age: 0,
    gender: '',
    bp: '',
    sugar: '',
    weight: '',
    allergies: 'NKDA',
  });

  // 1. Clinical Diagnosis
  readonly commonDiagnoses = [
    '🫀 Primary Hypertension',
    '🩸 Dyslipidemia',
    '🩺 Type 2 Diabetes',
    '🌡️ Viral Fever',
    '🫁 Acute Bronchitis',
    '🔥 Acid Reflux / GERD',
  ];
  readonly selectedDiagnoses = signal<string[]>([]);
  readonly customDiagnosis = signal<string>('');

  // 2. Prescribed Medications
  readonly prescriptions = signal<PrescriptionItemDto[]>([]);

  // Available Quick Add Meds
  readonly quickAddMeds: AvailableMedicine[] = [
    {
      name: 'Tab. Metformin',
      dosage: '500mg',
      defaultTiming: '1-0-1',
      defaultFood: 'After Food',
      defaultDuration: 30,
    },
    {
      name: 'Tab. Paracetamol',
      dosage: '650mg',
      defaultTiming: '1-0-1',
      defaultFood: 'After Food',
      defaultDuration: 5,
    },
    {
      name: 'Tab. Pantoprazole',
      dosage: '40mg',
      defaultTiming: '1-0-0',
      defaultFood: 'Before Food',
      defaultDuration: 14,
    },
    {
      name: 'Tab. Azithromycin',
      dosage: '500mg',
      defaultTiming: '0-0-1',
      defaultFood: 'After Food',
      defaultDuration: 5,
    },
    {
      name: 'Syp. Multivitamin',
      dosage: '10ml',
      defaultTiming: '0-1-0',
      defaultFood: 'After Food',
      defaultDuration: 15,
    },
  ];

  // 3. Recommended Lab Tests
  readonly commonTests = [
    '🧪 Lipid Profile',
    '🧪 HbA1c',
    '🧪 CBC (Blood Count)',
    '🧪 Serum Creatinine',
    '🧪 Urine Routine',
    '🧪 Liver Function Test (LFT)',
  ];
  readonly selectedTests = signal<string[]>(['🧪 Lipid Profile', '🧪 HbA1c']);

  // 4. Treatment Instructions & Dietary Advice
  readonly adviceChips = [
    '🥗 Low Salt Diet',
    '🏃 30m Brisk Walk Daily',
    '🚫 Avoid Oily & Spicy Foods',
    '💧 Drink 3L Water Daily',
    '😴 Adequate Sleep (7-8 hrs)',
  ];
  readonly selectedAdvice = signal<string[]>([
    '🥗 Low Salt Diet',
    '🏃 30m Brisk Walk Daily',
    '🚫 Avoid Oily & Spicy Foods',
  ]);
  readonly customInstructions = signal<string>('Review reports in 30 days.');

  // 5. Follow-Up Schedule
  readonly followUpOptions = [
    { label: '7 Days', days: 7 },
    { label: '14 Days', days: 14 },
    { label: '30 Days', days: 30 },
    { label: 'SOS', days: 0 },
  ];
  readonly selectedFollowUpDays = signal<number>(30);

  readonly followUpDateCalculated = computed(() => {
    const days = this.selectedFollowUpDays();
    if (days === 0) return 'SOS (As Needed)';
    const date = new Date();
    date.setDate(date.getDate() + days);
    return date.toISOString().split('T')[0];
  });

  readonly isSaving = signal<boolean>(false);

  private readonly router = inject(Router);

  // Diagnosis handlers
  toggleDiagnosis(item: string): void {
    this.selectedDiagnoses.update(list =>
      list.includes(item) ? list.filter(d => d !== item) : [...list, item],
    );
  }

  addCustomDiagnosis(): void {
    const text = this.customDiagnosis().trim();
    if (text && !this.selectedDiagnoses().includes(text)) {
      this.selectedDiagnoses.update(list => [...list, text]);
      this.customDiagnosis.set('');
    }
  }

  // Prescription handlers
  addMedication(med: AvailableMedicine): void {
    const newItem: PrescriptionItemDto = {
      medicineName: med.name,
      dosage: med.dosage,
      frequency: `${med.defaultTiming} (${med.defaultFood})`,
      durationDays: med.defaultDuration,
      instructions: `Take ${med.defaultFood.toLowerCase()}`,
    };
    this.prescriptions.update(list => [...list, newItem]);
  }

  removeMedication(index: number): void {
    this.prescriptions.update(list => list.filter((_, i) => i !== index));
  }

  updateDuration(index: number, days: number): void {
    this.prescriptions.update(list =>
      list.map((item, i) => (i === index ? { ...item, durationDays: days } : item)),
    );
  }

  // Lab Test handlers
  toggleTest(test: string): void {
    this.selectedTests.update(list =>
      list.includes(test) ? list.filter(t => t !== test) : [...list, test],
    );
  }

  // Advice handlers
  toggleAdvice(advice: string): void {
    this.selectedAdvice.update(list =>
      list.includes(advice) ? list.filter(a => a !== advice) : [...list, advice],
    );
  }

  // Follow-up handler
  selectFollowUp(days: number): void {
    this.selectedFollowUpDays.set(days);
  }

  // Navigation and Save
  closeDrawer(): void {
    this.router.navigate(['/doctor/queue']);
  }

  saveAndComplete(): void {
    this.isSaving.set(true);

    const consultationData: Partial<ConsultationNoteDto> = {
      diagnosis: this.selectedDiagnoses().join('; '),
      prescriptions: this.prescriptions(),
      recommendedTests: this.selectedTests(),
      treatmentInstructions: [...this.selectedAdvice(), this.customInstructions()]
        .filter(Boolean)
        .join('. '),
      followUpDate: this.followUpDateCalculated(),
    };
    void consultationData;

    // Simulated save feedback and redirect to queue
    setTimeout(() => {
      this.isSaving.set(false);
      this.router.navigate(['/doctor/queue']);
    }, 300);
  }
}
