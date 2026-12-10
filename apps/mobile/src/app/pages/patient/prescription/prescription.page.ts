import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { IonContent, IonSpinner } from '@ionic/angular';
import { TokensService } from '@medical-proj/shared-data-access';

@Component({
  selector: 'app-mobile-patient-prescription',
  standalone: true,
  imports: [CommonModule, IonContent, IonSpinner],
  templateUrl: './prescription.page.html',
  styleUrl: './prescription.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MobilePatientPrescriptionPage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly tokensService = inject(TokensService);

  readonly isLoading = signal(true);
  readonly errorMessage = signal<string | null>(null);
  readonly clinicName = signal('');
  readonly doctorName = signal('');
  readonly patientName = signal('');
  readonly tokenNumber = signal(0);
  readonly notes = signal('');
  readonly medications = signal<Array<{ name: string; dosage: string; duration: string }>>([]);

  ngOnInit(): void {
    const code = this.route.snapshot.paramMap.get('tokenCode') || '';
    if (!code) {
      this.isLoading.set(false);
      this.errorMessage.set('Missing prescription token.');
      return;
    }

    this.tokensService.trackToken(code).subscribe({
      next: res => {
        const data = res.data;
        this.clinicName.set(data?.clinic?.name || 'OPD Clinic');
        this.doctorName.set(data?.doctor?.name || 'Attending Doctor');
        this.patientName.set(data?.token?.patientName || 'Patient');
        this.tokenNumber.set(Number(data?.token?.tokenNumber || 0));
        this.notes.set(data?.consultationNote?.notes || '');
        this.medications.set(data?.consultationNote?.medications ?? []);
        this.isLoading.set(false);
      },
      error: () => {
        this.errorMessage.set('Unable to load digital prescription.');
        this.isLoading.set(false);
      },
    });
  }
}
