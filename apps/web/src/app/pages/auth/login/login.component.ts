import {
  Component,
  ChangeDetectionStrategy,
  signal,
  computed,
  inject,
  OnInit,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '@medical-proj/shared-data-access';
import { getDefaultRouteForRole } from '../../../core/guards/role.guard';

export type LoginMode = 'PASSWORD' | 'OTP';

@Component({
  selector: 'med-login',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoginComponent implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  private readonly phoneRegex = /^[6-9]\d{9}$/;

  readonly loginMode = signal<LoginMode>('PASSWORD');
  readonly isSubmitting = signal<boolean>(false);
  readonly errorMessage = signal<string | null>(null);

  // Password mode signals
  readonly identifier = signal<string>('');
  readonly identifierTouched = signal<boolean>(false);
  readonly password = signal<string>('');
  readonly passwordTouched = signal<boolean>(false);

  // OTP mode signals
  readonly phone = signal<string>('');
  readonly phoneTouched = signal<boolean>(false);
  readonly otpCode = signal<string>('');
  readonly otpSent = signal<boolean>(false);

  readonly isIdentifierValid = computed(() => this.identifier().trim().length >= 2);
  readonly isPasswordValid = computed(() => this.password().length >= 6);
  readonly isPasswordFormValid = computed(() => this.isIdentifierValid() && this.isPasswordValid());

  readonly identifierError = computed<string | null>(() => {
    if (!this.identifierTouched()) return null;
    return this.isIdentifierValid() ? null : 'Enter your email or username.';
  });

  readonly passwordError = computed<string | null>(() => {
    if (!this.passwordTouched()) return null;
    if (!this.password()) return 'Password is required.';
    return this.isPasswordValid() ? null : 'Password must be at least 6 characters.';
  });

  readonly isPhoneValid = computed(() => this.phoneRegex.test(this.phone().replace(/[\s-]/g, '')));
  readonly phoneError = computed<string | null>(() => {
    const cleaned = this.phone().replace(/[\s-]/g, '');
    if (!cleaned) return this.phoneTouched() ? 'Mobile number is required.' : null;
    return this.phoneRegex.test(cleaned) ? null : 'Enter a valid 10-digit mobile number.';
  });

  ngOnInit(): void {
    if (typeof localStorage !== 'undefined') {
      this.identifier.set(localStorage.getItem('med_last_identifier') || '');
      this.phone.set(localStorage.getItem('med_last_phone') || '');
    }
    this.password.set('');
    this.passwordTouched.set(false);
    this.otpCode.set('');
    this.otpSent.set(false);
  }

  setMode(mode: LoginMode): void {
    this.loginMode.set(mode);
    this.errorMessage.set(null);
  }

  submitPasswordLogin(): void {
    this.identifierTouched.set(true);
    this.passwordTouched.set(true);
    if (!this.isPasswordFormValid() || this.isSubmitting()) return;

    this.isSubmitting.set(true);
    this.errorMessage.set(null);

    this.authService.login(this.identifier().trim(), this.password()).subscribe({
      next: res => {
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem('med_last_identifier', this.identifier().trim());
        }
        this.password.set('');
        this.passwordTouched.set(false);
        this.isSubmitting.set(false);
        const user = res.data?.user;
        if (user?.mustChangePassword) {
          this.router.navigate(['/change-password']);
          return;
        }
        this.router.navigate([getDefaultRouteForRole(user?.role)]);
      },
      error: err => {
        this.isSubmitting.set(false);
        this.errorMessage.set(err?.error?.message || 'Invalid credentials. Please try again.');
      },
    });
  }

  requestMobileOtp(): void {
    this.phoneTouched.set(true);
    if (!this.isPhoneValid() || this.isSubmitting()) return;

    const cleaned = this.phone().replace(/[\s-]/g, '');
    const formatted = `+91${cleaned}`;
    this.isSubmitting.set(true);
    this.errorMessage.set(null);

    this.authService.sendOtp(formatted).subscribe({
      next: () => {
        this.isSubmitting.set(false);
        this.otpSent.set(true);
      },
      error: err => {
        this.isSubmitting.set(false);
        this.errorMessage.set(err?.error?.message || 'Failed to send OTP. Please try again.');
      },
    });
  }

  verifyMobileOtp(): void {
    if (!this.isPhoneValid() || this.otpCode().trim().length !== 6 || this.isSubmitting()) return;

    const cleaned = this.phone().replace(/[\s-]/g, '');
    const formatted = `+91${cleaned}`;
    this.isSubmitting.set(true);
    this.errorMessage.set(null);

    this.authService.verifyOtp(formatted, this.otpCode().trim()).subscribe({
      next: res => {
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem('med_last_phone', cleaned);
        }
        this.otpCode.set('');
        this.otpSent.set(false);
        this.isSubmitting.set(false);
        const role = res.data?.user?.role;
        this.router.navigate([getDefaultRouteForRole(role)]);
      },
      error: err => {
        this.isSubmitting.set(false);
        this.errorMessage.set(err?.error?.message || 'Invalid or expired OTP.');
      },
    });
  }
}
