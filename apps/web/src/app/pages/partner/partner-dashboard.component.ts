import {
  Component,
  ChangeDetectionStrategy,
  computed,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { AuthService } from '@medical-proj/shared-data-access';

interface PartnerOrgItem {
  id: string;
  name: string;
  model: 'SOLO_CLINIC' | 'POLYCLINIC' | 'HOSPITAL';
  slug: string;
  onboardingPersonId: string;
  clinicsCount: number;
  doctorsCount: number;
  status: 'ACTIVE' | 'PENDING';
}

@Component({
  selector: 'med-partner-dashboard',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="partner-page">
      <div class="partner-card">
        <header class="partner-header">
          <div>
            <span class="partner-badge">🤝 ONBOARDING PARTNER PORTAL</span>
            <h1 class="partner-title">
              Welcome, {{ authService.currentUser()?.name || 'Field Partner' }}
            </h1>
            <p class="partner-desc">
              Referred organizations, active clinics, and onboarding status.
            </p>
          </div>
          <div class="partner-actions">
            <button type="button" class="onboard-btn" (click)="goToOnboarding()">
              ➕ Onboard New Clinic
            </button>
            <button type="button" class="logout-btn" (click)="logout()">Sign Out</button>
          </div>
        </header>

        <section class="partner-metrics">
          <div class="metric-tile">
            <span class="metric-val">{{ referredOrgs().length }}</span>
            <span class="metric-lbl">Referred Organizations</span>
          </div>
          <div class="metric-tile">
            <span class="metric-val">{{ totalClinics() }}</span>
            <span class="metric-lbl">Active Clinics</span>
          </div>
          <div class="metric-tile">
            <span class="metric-val">{{ totalDoctors() }}</span>
            <span class="metric-lbl">Onboarded Doctors</span>
          </div>
        </section>

        <section class="partner-list">
          <h2 class="list-title">Referred Organizations</h2>
          @for (org of referredOrgs(); track org.id) {
            <div class="org-row">
              <div>
                <strong>{{ org.name }}</strong>
                <span class="org-sub"> • {{ org.model }} ({{ org.slug }})</span>
              </div>
              <span class="org-status">{{ org.clinicsCount }} Clinics</span>
            </div>
          }
          @if (referredOrgs().length === 0) {
            <p class="empty-note">No organizations referred under your code yet.</p>
          }
        </section>
      </div>
    </div>
  `,
  styles: [
    `
      .partner-page {
        min-height: 100vh;
        display: flex;
        align-items: flex-start;
        justify-content: center;
        padding: 32px 20px;
        background: linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%);
      }
      .partner-card {
        width: 100%;
        max-width: 820px;
        background: #ffffff;
        border-radius: 20px;
        padding: 28px;
        box-shadow: 0 20px 45px rgba(15, 23, 42, 0.08);
        display: flex;
        flex-direction: column;
        gap: 20px;
      }
      .partner-header {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        gap: 16px;
        flex-wrap: wrap;
      }
      .partner-actions {
        display: flex;
        gap: 10px;
      }
      .partner-badge {
        background: #fef3c7;
        color: #92400e;
        font-size: 11px;
        font-weight: 800;
        padding: 4px 12px;
        border-radius: 9999px;
      }
      .partner-title {
        margin: 8px 0 4px;
        font-size: 22px;
        font-weight: 800;
        color: #0f172a;
      }
      .partner-desc {
        margin: 0;
        font-size: 14px;
        color: #64748b;
      }
      .partner-metrics {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
        gap: 12px;
      }
      .metric-tile {
        padding: 14px 16px;
        border-radius: 12px;
        background: #f8fafc;
        border: 1px solid #e2e8f0;
        display: flex;
        flex-direction: column;
        gap: 4px;
      }
      .metric-val {
        font-size: 20px;
        font-weight: 800;
        color: #0f172a;
      }
      .metric-lbl {
        font-size: 12px;
        color: #64748b;
      }
      .list-title {
        margin: 0 0 10px;
        font-size: 15px;
        font-weight: 800;
        color: #0f172a;
      }
      .org-row {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 12px 14px;
        border-radius: 10px;
        border: 1px solid #e2e8f0;
        margin-bottom: 8px;
        font-size: 13px;
      }
      .org-sub {
        color: #64748b;
      }
      .org-status {
        font-weight: 700;
        color: #0d9488;
      }
      .empty-note {
        margin: 0;
        color: #64748b;
        font-size: 13px;
      }
      .onboard-btn {
        background: #4f46e5;
        color: #ffffff;
        border: none;
        padding: 10px 16px;
        border-radius: 10px;
        font-size: 13px;
        font-weight: 700;
        cursor: pointer;
      }
      .logout-btn {
        background: #0f172a;
        color: #ffffff;
        border: none;
        padding: 10px 16px;
        border-radius: 10px;
        font-size: 13px;
        font-weight: 700;
        cursor: pointer;
      }
    `,
  ],
})
export class PartnerDashboardComponent implements OnInit {
  readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  readonly organizations = signal<PartnerOrgItem[]>([]);

  readonly referredOrgs = computed(() => {
    const userId = this.authService.currentUser()?.id;
    const all = this.organizations();
    if (!userId) return all;
    const mine = all.filter(o => o.onboardingPersonId === userId);
    return mine.length > 0 ? mine : all;
  });

  readonly totalClinics = computed(() =>
    this.referredOrgs().reduce((sum, o) => sum + (o.clinicsCount ?? 0), 0),
  );

  readonly totalDoctors = computed(() =>
    this.referredOrgs().reduce((sum, o) => sum + (o.doctorsCount ?? 0), 0),
  );

  ngOnInit(): void {
    this.authService.getMasterDirectory().subscribe({
      next: res => {
        if (res?.data?.organizations) {
          this.organizations.set(res.data.organizations);
        }
      },
    });
  }

  goToOnboarding(): void {
    this.router.navigate(['/onboarding/register']);
  }

  logout(): void {
    this.authService.logout();
    this.router.navigate(['/login']);
  }
}
