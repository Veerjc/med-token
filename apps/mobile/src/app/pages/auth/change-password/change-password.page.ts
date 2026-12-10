import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { IonContent } from '@ionic/angular';
import { AuthService } from '@medical-proj/shared-data-access';
import { getDefaultRouteForRole } from '../../../core/guards/role.guard';

@Component({
  selector: 'app-mobile-change-password',
  standalone: true,
  imports: [CommonModule, FormsModule, IonContent],
  templateUrl: './change-password.page.html',
  styleUrl: './change-password.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MobileChangePasswordPage {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  readonly newPassword = signal('');
  readonly confirmPassword = signal('');
  readonly isSubmitting = signal(false);
  readonly errorMessage = signal<string | null>(null);

  submit(): void {
    if (this.isSubmitting()) return;

    const nextPw = this.newPassword().trim();
    const confirmPw = this.confirmPassword().trim();
    if (nextPw.length < 6) {
      this.errorMessage.set('Password must be at least 6 characters.');
      return;
    }
    if (nextPw !== confirmPw) {
      this.errorMessage.set('Passwords do not match.');
      return;
    }

    this.isSubmitting.set(true);
    this.errorMessage.set(null);
    this.authService.changePassword(nextPw, confirmPw).subscribe({
      next: res => {
        this.isSubmitting.set(false);
        const role = res.data?.role || this.authService.currentUser()?.role;
        void this.router.navigate([getDefaultRouteForRole(role)]);
      },
      error: err => {
        this.errorMessage.set(err?.error?.message || 'Unable to update password.');
        this.isSubmitting.set(false);
      },
    });
  }
}
