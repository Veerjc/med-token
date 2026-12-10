import { Component, ChangeDetectionStrategy, signal, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '@medical-proj/shared-data-access';
import { getDefaultRouteForRole } from '../../../core/guards/role.guard';

@Component({
  selector: 'med-change-password',
  standalone: true,
  imports: [CommonModule, FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="cp-page">
      <div class="cp-card">
        <span class="cp-badge">FIRST-TIME LOGIN SECURITY</span>
        <h1 class="cp-title">Change Your Password</h1>
        <p class="cp-desc">
          Please set a new personal password before accessing your MedToken portal.
        </p>

        @if (errorMessage()) {
          <div class="cp-error-banner">{{ errorMessage() }}</div>
        }

        <form class="cp-form" (ngSubmit)="submit()">
          <div class="cp-group">
            <label class="cp-lbl" for="new-pwd-input">New Password</label>
            <input
              id="new-pwd-input"
              name="newPassword"
              type="password"
              class="cp-input"
              [ngModel]="newPassword()"
              (ngModelChange)="newPassword.set($event)"
              (blur)="newPasswordTouched.set(true)"
              placeholder="Minimum 6 characters"
            />
            @if (newPasswordError()) {
              <span class="cp-err">{{ newPasswordError() }}</span>
            }
          </div>

          <div class="cp-group">
            <label class="cp-lbl" for="confirm-pwd-input">Confirm Password</label>
            <input
              id="confirm-pwd-input"
              name="confirmPassword"
              type="password"
              class="cp-input"
              [ngModel]="confirmPassword()"
              (ngModelChange)="confirmPassword.set($event)"
              (blur)="confirmPasswordTouched.set(true)"
              placeholder="Re-enter new password"
            />
            @if (confirmPasswordError()) {
              <span class="cp-err">{{ confirmPasswordError() }}</span>
            }
          </div>

          <button type="submit" class="cp-btn" [disabled]="!isFormValid() || isSubmitting()">
            {{ isSubmitting() ? 'Updating...' : 'Update Password & Continue ➔' }}
          </button>
        </form>
      </div>
    </div>
  `,
  styles: [
    `
      .cp-page {
        min-height: 100vh;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 20px;
        background: #f1f5f9;
      }
      .cp-card {
        width: 100%;
        max-width: 420px;
        background: #ffffff;
        border-radius: 16px;
        padding: 28px;
        border: 1px solid #e2e8f0;
        box-shadow: 0 12px 30px rgba(15, 23, 42, 0.08);
        display: flex;
        flex-direction: column;
        gap: 14px;
      }
      .cp-badge {
        align-self: flex-start;
        font-size: 10px;
        font-weight: 800;
        letter-spacing: 0.06em;
        color: #0369a1;
        background: #e0f2fe;
        padding: 4px 10px;
        border-radius: 9999px;
      }
      .cp-title {
        margin: 0;
        font-size: 22px;
        font-weight: 700;
        color: #0f172a;
      }
      .cp-desc {
        margin: 0;
        font-size: 13px;
        color: #64748b;
      }
      .cp-error-banner {
        background: #fef2f2;
        border: 1px solid #fecaca;
        color: #b91c1c;
        padding: 10px 12px;
        border-radius: 10px;
        font-size: 12px;
        font-weight: 600;
      }
      .cp-form {
        display: flex;
        flex-direction: column;
        gap: 14px;
      }
      .cp-group {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .cp-lbl {
        font-size: 12px;
        font-weight: 700;
        color: #334155;
      }
      .cp-input {
        padding: 10px 12px;
        border: 1px solid #cbd5e1;
        border-radius: 10px;
        font-size: 14px;
      }
      .cp-err {
        font-size: 11px;
        font-weight: 600;
        color: #dc2626;
      }
      .cp-btn {
        background: #0f172a;
        color: #ffffff;
        border: none;
        padding: 12px;
        border-radius: 10px;
        font-size: 14px;
        font-weight: 700;
        cursor: pointer;

        &:disabled {
          opacity: 0.45;
          cursor: not-allowed;
        }
      }
    `,
  ],
})
export class ChangePasswordComponent {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  readonly newPassword = signal<string>('');
  readonly newPasswordTouched = signal<boolean>(false);
  readonly confirmPassword = signal<string>('');
  readonly confirmPasswordTouched = signal<boolean>(false);
  readonly isSubmitting = signal<boolean>(false);
  readonly errorMessage = signal<string | null>(null);

  readonly isFormValid = computed(
    () => this.newPassword().length >= 6 && this.confirmPassword() === this.newPassword(),
  );

  readonly newPasswordError = computed(() => {
    if (!this.newPasswordTouched()) return null;
    if (!this.newPassword()) return 'New password is required.';
    if (this.newPassword().length < 6) return 'Password must be at least 6 characters.';
    return null;
  });

  readonly confirmPasswordError = computed(() => {
    if (!this.confirmPasswordTouched()) return null;
    if (this.confirmPassword() !== this.newPassword()) return 'Passwords do not match.';
    return null;
  });

  submit(): void {
    this.newPasswordTouched.set(true);
    this.confirmPasswordTouched.set(true);
    if (!this.isFormValid() || this.isSubmitting()) return;

    this.isSubmitting.set(true);
    this.errorMessage.set(null);

    this.authService.changePassword(this.newPassword(), this.confirmPassword()).subscribe({
      next: () => {
        this.isSubmitting.set(false);
        const role = this.authService.currentUser()?.role;
        this.router.navigate([getDefaultRouteForRole(role)]);
      },
      error: err => {
        this.isSubmitting.set(false);
        this.errorMessage.set(err?.error?.message || 'Failed to update password.');
      },
    });
  }
}
