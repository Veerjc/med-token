import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { IonContent } from '@ionic/angular';
import { AuthService } from '@medical-proj/shared-data-access';

@Component({
  selector: 'app-mobile-patient-wallet',
  standalone: true,
  imports: [CommonModule, IonContent],
  templateUrl: './wallet.page.html',
  styleUrl: './wallet.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MobilePatientWalletPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly patientName = computed(() => this.auth.currentUser()?.name || 'Patient');
  readonly patientPhone = computed(() => this.auth.currentUser()?.phone || '');
  readonly walletBalance = signal(0);

  goToBookings(): void {
    void this.router.navigate(['/bookings']);
  }

  goToSearch(): void {
    void this.router.navigate(['/search']);
  }
}
