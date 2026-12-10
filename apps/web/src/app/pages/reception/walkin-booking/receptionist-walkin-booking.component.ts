import {
  Component,
  ChangeDetectionStrategy,
  signal,
  computed,
  inject,
  OnInit,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import * as QRCode from 'qrcode';
import { AuthService, DiscoveryService } from '@medical-proj/shared-data-access';

export type ConsultationType = 'REGULAR' | 'FOLLOWUP' | 'EMERGENCY';
export type PaymentMode = 'CASH' | 'UPI';

export interface WalkinDoctorOption {
  id: string;
  name: string;
  qualification: string;
  department: string;
  roomNumber: string;
  baseFee: number;
  currentWaitingCount: number;
}

export interface WalkinVitals {
  bp: string;
  pulse: string;
  sugar: string;
  weight: string;
}

export interface IssuedTokenResult {
  tokenNumber: number;
  doctorName: string;
  department: string;
  roomNumber: string;
  patientName: string;
  totalAmount: number;
  paymentMode: PaymentMode;
  estimatedWaitMins: number;
  trackingCode: string;
}

@Component({
  selector: 'med-receptionist-walkin-booking',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './receptionist-walkin-booking.component.html',
  styleUrl: './receptionist-walkin-booking.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReceptionistWalkinBookingComponent implements OnInit {
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);
  private readonly discovery = inject(DiscoveryService);

  // Doctor & Room Context
  readonly doctors = signal<WalkinDoctorOption[]>([
    {
      id: 'doc-1',
      name: 'Dr. General OPD',
      qualification: 'MBBS, MD',
      department: 'General Medicine',
      roomNumber: 'ROOM 1A',
      baseFee: 500,
      currentWaitingCount: 0,
    },
  ]);

  readonly selectedDoctorId = signal<string>('doc-1');
  readonly selectedDoctor = computed(() => {
    const list = this.doctors();
    return list.find(d => d.id === this.selectedDoctorId()) ?? list[0];
  });

  // 1. Patient Lookup
  readonly phone = signal<string>('');
  readonly patientName = signal<string>('');
  readonly age = signal<number | null>(null);
  readonly gender = signal<'M' | 'F' | 'Other'>('M');
  readonly isExistingPatient = signal<boolean>(false);
  readonly pastVisitsCount = signal<number>(0);

  // 2. Consultation Type
  readonly consultationType = signal<ConsultationType>('REGULAR');

  // 3. Vitals Pre-Check
  readonly vitals = signal<WalkinVitals>({
    bp: '',
    pulse: '',
    sugar: '',
    weight: '',
  });

  // 4. Payment Collection (Cash or UPI only)
  readonly paymentMode = signal<PaymentMode>('CASH');
  readonly platformFee = 0;
  readonly showCashConfirmModal = signal<boolean>(false);
  readonly upiQrDataUrl = signal<string>('');
  readonly trackingQrDataUrl = signal<string>('');

  readonly consultationFee = computed(() => {
    const type = this.consultationType();
    if (type === 'FOLLOWUP') return 0;
    if (type === 'EMERGENCY') return this.selectedDoctor().baseFee + 200;
    return this.selectedDoctor().baseFee;
  });

  readonly totalAmount = computed(() => {
    return this.consultationFee() + this.platformFee;
  });

  // 5. Printing & Delivery Options
  readonly autoPrintSlip = signal<boolean>(true);
  readonly sendWhatsApp = signal<boolean>(true);

  // Issuance State
  readonly isIssuing = signal<boolean>(false);
  readonly issuedResult = signal<IssuedTokenResult | null>(null);

  ngOnInit(): void {
    const clinicId = this.auth.currentUser()?.clinicId;
    if (clinicId) {
      this.discovery.resolveClinicQr(clinicId).subscribe({
        next: res => {
          const docs = (res?.data?.doctors ?? []) as Array<{
            id: string;
            user?: { name?: string };
            name?: string;
            department?: { name?: string };
            specialty?: string;
            qualifications?: string;
            consultationFee?: number;
          }>;
          if (docs.length > 0) {
            this.doctors.set(
              docs.map((doc, idx) => ({
                id: doc.id,
                name: doc.user?.name ?? doc.name ?? 'Doctor',
                qualification: doc.qualifications ?? 'MBBS',
                department: doc.department?.name ?? doc.specialty ?? 'General OPD',
                roomNumber: `ROOM ${idx + 1}`,
                baseFee: doc.consultationFee ?? 500,
                currentWaitingCount: 0,
              })),
            );
            this.selectedDoctorId.set(docs[0].id);
          }
        },
      });
    }
  }

  selectDoctor(doctorId: string): void {
    this.selectedDoctorId.set(doctorId);
    if (this.paymentMode() === 'UPI') {
      void this.refreshUpiQr();
    }
  }

  // Phone Lookup Simulation
  lookupPhone(): void {
    const p = this.phone().trim();
    if (!p) return;
    this.isExistingPatient.set(false);
    this.pastVisitsCount.set(0);
  }

  setConsultationType(type: ConsultationType): void {
    this.consultationType.set(type);
    if (this.paymentMode() === 'UPI') {
      void this.refreshUpiQr();
    }
  }

  setPaymentMode(mode: PaymentMode): void {
    this.paymentMode.set(mode);
    if (mode === 'UPI') {
      void this.refreshUpiQr();
    }
  }

  private async refreshUpiQr(): Promise<void> {
    const upiUri = `upi://pay?pa=clinic@upi&pn=MedToken%20OPD&am=${this.totalAmount()}&cu=INR`;
    const url = await QRCode.toDataURL(upiUri, { width: 180, margin: 1 });
    this.upiQrDataUrl.set(url);
  }

  updateVital(key: keyof WalkinVitals, value: string): void {
    this.vitals.update(v => ({ ...v, [key]: value }));
  }

  // Token Generation
  issueWalkInToken(): void {
    if (this.paymentMode() === 'CASH' && !this.showCashConfirmModal()) {
      this.showCashConfirmModal.set(true);
      return;
    }
    this.finalizeBooking();
  }

  confirmCashCollection(): void {
    this.showCashConfirmModal.set(false);
    this.finalizeBooking();
  }

  cancelCashCollection(): void {
    this.showCashConfirmModal.set(false);
  }

  private finalizeBooking(): void {
    this.isIssuing.set(true);

    const trackingCode = `MED-${Date.now().toString(36).toUpperCase()}`;
    const result: IssuedTokenResult = {
      tokenNumber: 15,
      doctorName: this.selectedDoctor().name,
      department: this.selectedDoctor().department,
      roomNumber: this.selectedDoctor().roomNumber,
      patientName: this.patientName(),
      totalAmount: this.totalAmount(),
      paymentMode: this.paymentMode(),
      estimatedWaitMins: (this.selectedDoctor().currentWaitingCount + 1) * 6,
      trackingCode,
    };

    const origin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:4200';
    void QRCode.toDataURL(`${origin}/track/${trackingCode}`, { width: 160, margin: 1 }).then(url =>
      this.trackingQrDataUrl.set(url),
    );

    setTimeout(() => {
      this.isIssuing.set(false);
      this.issuedResult.set(result);
    }, 200);
  }

  closeDrawer(): void {
    this.router.navigate(['/reception/roster']);
  }

  printSlipAgain(): void {
    alert('Sending 80mm ESC/POS command to front desk thermal printer...');
  }

  issueAnother(): void {
    this.issuedResult.set(null);
    this.phone.set('');
    this.patientName.set('');
    this.isExistingPatient.set(false);
  }
}
