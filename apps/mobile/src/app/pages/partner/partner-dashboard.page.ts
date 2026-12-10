import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { IonContent } from '@ionic/angular';
import { AuthService } from '@medical-proj/shared-data-access';

@Component({
  selector: 'app-mobile-partner-dashboard',
  standalone: true,
  imports: [CommonModule, IonContent],
  templateUrl: './partner-dashboard.page.html',
  styleUrl: './partner-dashboard.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MobilePartnerDashboardPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  readonly partnerName = computed(() => this.auth.currentUser()?.name || 'Partner');

  onboardClinic(): void {
    void this.router.navigate(['/onboarding/register']);
  }
}
