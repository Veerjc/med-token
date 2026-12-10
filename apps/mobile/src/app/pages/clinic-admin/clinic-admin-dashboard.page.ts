import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { IonContent } from '@ionic/angular';

@Component({
  selector: 'app-mobile-clinic-admin-dashboard',
  standalone: true,
  imports: [CommonModule, IonContent],
  templateUrl: './clinic-admin-dashboard.page.html',
  styleUrl: './clinic-admin-dashboard.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MobileClinicAdminDashboardPage {
  private readonly router = inject(Router);
  go(path: string): void {
    void this.router.navigate([path]);
  }
}
