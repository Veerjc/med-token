import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AuthService } from '@medical-proj/shared-data-access';

@Component({
  selector: 'med-clinic-admin-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="ca-page">
      <div class="ca-container">
        <header class="ca-header">
          <span class="ca-badge">CLINIC ADMIN WORKSPACE</span>
          <h1 class="ca-title">
            Welcome, {{ authService.currentUser()?.name || 'Clinic Administrator' }}
          </h1>
          <p class="ca-sub">Configure your clinic branches, schedules, QR standees, and staff.</p>
        </header>

        <section class="ca-grid">
          <a routerLink="/onboarding/clinic-setup" class="ca-card ca-card--primary">
            <h2 class="ca-card-title">Clinic Setup Wizard</h2>
            <p class="ca-card-desc">
              Configure specialties, consultation fees, shifts, and download your entrance QR
              standee.
            </p>
            <span class="ca-card-cta">Open Clinic Setup ➔</span>
          </a>

          <a routerLink="/onboarding/register" class="ca-card">
            <h2 class="ca-card-title">Onboard Doctors & Staff</h2>
            <p class="ca-card-desc">
              Add doctors, reception staff, and additional OPD branches directly.
            </p>
            <span class="ca-card-cta">Manage Onboarding ➔</span>
          </a>

          <a routerLink="/reception/roster" class="ca-card">
            <h2 class="ca-card-title">Reception Roster</h2>
            <p class="ca-card-desc">View live OPD room roster and front desk operations.</p>
            <span class="ca-card-cta">Open Roster ➔</span>
          </a>

          <a routerLink="/reception/cash-ledger" class="ca-card">
            <h2 class="ca-card-title">Cash & Collections Ledger</h2>
            <p class="ca-card-desc">Review counter payments, UPI splits, and daily settlements.</p>
            <span class="ca-card-cta">View Ledger ➔</span>
          </a>

          <a routerLink="/sessions/new" class="ca-card">
            <h2 class="ca-card-title">Open OPD Session</h2>
            <p class="ca-card-desc">
              Register a new session for any doctor or auto-generate today's clinic sessions.
            </p>
            <span class="ca-card-cta">New Session ➔</span>
          </a>
        </section>
      </div>
    </div>
  `,
  styles: [
    `
      .ca-page {
        min-height: calc(100vh - 60px);
        background: #f8fafc;
        padding: 28px 20px;
      }
      .ca-container {
        max-width: 1120px;
        margin: 0 auto;
        display: flex;
        flex-direction: column;
        gap: 24px;
      }
      .ca-header {
        background: #ffffff;
        border: 1px solid #e2e8f0;
        border-radius: 16px;
        padding: 24px;
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .ca-badge {
        align-self: flex-start;
        font-size: 11px;
        font-weight: 700;
        color: #0f766e;
        background: #ccfbf1;
        padding: 4px 10px;
        border-radius: 9999px;
      }
      .ca-title {
        margin: 0;
        font-size: 24px;
        font-weight: 800;
        color: #0f172a;
      }
      .ca-sub {
        margin: 0;
        font-size: 14px;
        color: #64748b;
      }
      .ca-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
        gap: 16px;
      }
      .ca-card {
        background: #ffffff;
        border: 1px solid #e2e8f0;
        border-radius: 14px;
        padding: 20px;
        text-decoration: none;
        display: flex;
        flex-direction: column;
        gap: 8px;
        transition: all 0.15s ease;

        &:hover {
          border-color: #0d9488;
          box-shadow: 0 6px 18px rgba(15, 23, 42, 0.06);
        }
      }
      .ca-card--primary {
        border-color: #0d9488;
        background: #f0fdfa;
      }
      .ca-card-title {
        margin: 0;
        font-size: 16px;
        font-weight: 700;
        color: #0f172a;
      }
      .ca-card-desc {
        margin: 0;
        font-size: 13px;
        color: #475569;
        line-height: 1.5;
      }
      .ca-card-cta {
        margin-top: auto;
        padding-top: 8px;
        font-size: 13px;
        font-weight: 700;
        color: #0f766e;
      }
    `,
  ],
})
export class ClinicAdminDashboardComponent {
  readonly authService = inject(AuthService);
}
