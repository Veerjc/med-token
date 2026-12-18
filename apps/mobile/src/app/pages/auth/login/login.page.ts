import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { IonContent } from '@ionic/angular';
import { AuthService } from '@medical-proj/shared-data-access';
import { getDefaultRouteForRole } from '../../../core/guards/role.guard';

@Component({
  selector: 'app-mobile-login',
  standalone: true,
  imports: [CommonModule, FormsModule, IonContent],
  templateUrl: './login.page.html',
  styleUrl: './login.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MobileLoginPage implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  readonly mode = signal<'PATIENT' | 'STAFF'>('PATIENT');
  readonly phone = signal('');
  readonly otp = signal('');
  readonly otpSent = signal(false);

  readonly email = signal('');
  readonly password = signal('');

  readonly isLoading = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly normalizedPhone = computed(() => {
    const digits = this.phone().replace(/\D/g, '');
    return digits.length >= 10 ? `+91${digits.slice(-10)}` : '';
  });

  readonly isPhoneValid = computed(() => this.normalizedPhone().length === 13);

  ngOnInit(): void {
    this.resetSecretsAndRestoreIdentifier();
  }

  ionViewWillEnter(): void {
    this.resetSecretsAndRestoreIdentifier();
  }

  private resetSecretsAndRestoreIdentifier(): void {
    if (typeof localStorage !== 'undefined') {
      this.email.set(localStorage.getItem('med_last_identifier') || '');
      this.phone.set(localStorage.getItem('med_last_phone') || '');
    }
    this.password.set('');
    this.otp.set('');
    this.otpSent.set(false);
    this.errorMessage.set(null);
  }

  setMode(nextMode: 'PATIENT' | 'STAFF'): void {
    this.mode.set(nextMode);
    this.errorMessage.set(null);
  }

  sendOtp(): void {
    if (!this.isPhoneValid() || this.isLoading()) return;
    this.isLoading.set(true);
    this.errorMessage.set(null);

    this.authService.sendOtp(this.normalizedPhone()).subscribe({
      next: () => {
        this.otpSent.set(true);
        this.isLoading.set(false);
      },
      error: err => {
        this.errorMessage.set(err?.error?.message || 'Failed to send OTP. Please retry.');
        this.isLoading.set(false);
      },
    });
  }

  verifyOtp(): void {
    if (!this.isPhoneValid() || this.otp().trim().length < 4 || this.isLoading()) return;
    this.isLoading.set(true);
    this.errorMessage.set(null);

    this.authService.verifyOtp(this.normalizedPhone(), this.otp().trim(), true).subscribe({
      next: res => {
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem('med_last_phone', this.phone().replace(/\D/g, '').slice(-10));
        }
        this.otp.set('');
        this.otpSent.set(false);
        this.isLoading.set(false);
        const user = res.data?.user;
        if (user?.mustChangePassword) {
          void this.router.navigate(['/change-password']);
          return;
        }
        void this.router.navigate([getDefaultRouteForRole(user?.role)]);
      },
      error: err => {
        this.errorMessage.set(err?.error?.message || 'Invalid OTP. Please try again.');
        this.isLoading.set(false);
      },
    });
  }

  staffLogin(): void {
    if (!this.email().trim() || !this.password() || this.isLoading()) return;
    this.isLoading.set(true);
    this.errorMessage.set(null);

    this.authService.login(this.email().trim(), this.password()).subscribe({
      next: res => {
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem('med_last_identifier', this.email().trim());
        }
        this.password.set('');
        this.isLoading.set(false);
        const user = res.data?.user;
        if (user?.mustChangePassword) {
          void this.router.navigate(['/change-password']);
          return;
        }
        void this.router.navigate([getDefaultRouteForRole(user?.role)]);
      },
      error: err => {
        this.errorMessage.set(err?.error?.message || 'Invalid email or password.');
        this.isLoading.set(false);
      },
    });
  }
}
