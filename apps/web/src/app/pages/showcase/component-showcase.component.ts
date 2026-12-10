import { Component, inject, signal, ChangeDetectionStrategy } from '@angular/core';
import {
  ThemeService,
  StatusBadgeComponent,
  TokenHeroCardComponent,
  WaitTimePillComponent,
  QueueRailComponent,
  HeroCardState,
} from '@medical-proj/shared-ui';

@Component({
  selector: 'med-component-showcase',
  standalone: true,
  imports: [
    StatusBadgeComponent,
    TokenHeroCardComponent,
    WaitTimePillComponent,
    QueueRailComponent,
  ],
  template: `
    <main
      style="padding: 24px; max-width: 600px; margin: 0 auto; display: flex; flex-direction: column; gap: 24px;"
    >
      <!-- Header -->
      <header style="display: flex; justify-content: space-between; align-items: center;">
        <h1 style="font-size: 20px; font-weight: 700; margin: 0;">MedToken Component Showcase</h1>
        <button
          type="button"
          (click)="theme.toggleTheme()"
          style="padding: 8px 16px; border-radius: 9999px; cursor: pointer; background: var(--med-surface-elevated); color: var(--med-text-primary); border: 1px solid var(--med-border); font-size: 13px; font-weight: 600;"
        >
          🌓 Theme: {{ theme.activeMode() }}
        </button>
      </header>

      <!-- Section 1: Hero Card with Interactive State Switcher -->
      <section style="display: flex; flex-direction: column; gap: 14px;">
        <div style="display: flex; justify-content: space-between; align-items: center;">
          <h2
            style="font-size: 14px; font-weight: 600; color: var(--med-text-secondary); margin: 0;"
          >
            1. Token Hero Card (Screen P3 / D2)
          </h2>
          <!-- Quick State Toggle Buttons -->
          <div style="display: flex; gap: 6px;">
            <button
              type="button"
              (click)="setCardState('WAITING', 6)"
              style="padding: 4px 10px; border-radius: 6px; font-size: 11px; font-weight: 600; cursor: pointer; border: 1px solid var(--med-border); background: var(--med-surface-elevated); color: var(--med-text-primary);"
            >
              Waiting (6 Ahead)
            </button>
            <button
              type="button"
              (click)="setCardState('WAITING', 2)"
              style="padding: 4px 10px; border-radius: 6px; font-size: 11px; font-weight: 600; cursor: pointer; border: 1px solid var(--med-amber); background: var(--med-amber-soft); color: var(--med-amber);"
            >
              Amber Alert (2 Ahead)
            </button>
            <button
              type="button"
              (click)="setCardState('SERVING', 0)"
              style="padding: 4px 10px; border-radius: 6px; font-size: 11px; font-weight: 600; cursor: pointer; border: 1px solid var(--med-emerald); background: var(--med-emerald-soft); color: var(--med-emerald);"
            >
              Serving
            </button>
          </div>
        </div>

        <med-token-hero-card
          [tokenNumber]="14"
          [status]="currentStatus()"
          [tokensAhead]="currentAhead()"
          estimatedWaitMins="15–20"
          doctorName="Dr. Sarah Jenkins, MD"
          roomNumber="Room 2B"
          clinicName="Apex Health Clinic • Bangalore"
        >
        </med-token-hero-card>
      </section>

      <!-- Section 2: 1-Second Pictorial Queue Rail -->
      <section
        style="display: flex; flex-direction: column; gap: 12px; background: var(--med-surface); padding: 20px; border-radius: 16px; border: 1px solid var(--med-border);"
      >
        <h2 style="font-size: 14px; font-weight: 600; color: var(--med-text-secondary); margin: 0;">
          2. 1-Second Pictorial Queue Rail (Screen P3)
        </h2>

        <med-queue-rail
          [servingToken]="8"
          [myToken]="14"
          [tokensAhead]="currentAhead()"
          [isServing]="currentStatus() === 'SERVING'"
        >
        </med-queue-rail>
      </section>

      <!-- Section 3: Wait Time Pills & Doctor Pause Handlers (Corner Case #4) -->
      <section
        style="display: flex; flex-direction: column; gap: 12px; background: var(--med-surface); padding: 20px; border-radius: 16px; border: 1px solid var(--med-border);"
      >
        <h2 style="font-size: 14px; font-weight: 600; color: var(--med-text-secondary); margin: 0;">
          3. Dynamic Wait Time & Pause Pills (Corner Case #4)
        </h2>

        <div style="display: flex; flex-wrap: wrap; gap: 10px; align-items: center;">
          <med-wait-time-pill waitMins="15–20" [tokensAhead]="3"></med-wait-time-pill>
          <med-wait-time-pill [isServing]="true"></med-wait-time-pill>
          <med-wait-time-pill sessionStatus="LUNCH_BREAK"></med-wait-time-pill>
          <med-wait-time-pill sessionStatus="ON_ROUNDS"></med-wait-time-pill>
          <med-wait-time-pill sessionStatus="EMERGENCY_DUTY"></med-wait-time-pill>
          <med-wait-time-pill waitMins="8" [compact]="true"></med-wait-time-pill>
        </div>
      </section>

      <!-- Section 4: Status Badges -->
      <section
        style="display: flex; flex-direction: column; gap: 12px; background: var(--med-surface); padding: 20px; border-radius: 16px; border: 1px solid var(--med-border);"
      >
        <h2 style="font-size: 14px; font-weight: 600; color: var(--med-text-secondary); margin: 0;">
          4. Status Badges (WCAG a11y)
        </h2>

        <div style="display: flex; flex-wrap: wrap; gap: 10px; align-items: center;">
          <med-status-badge variant="emerald" ariaLabel="Dr. Sarah Chen is actively consulting">
            ● Now Serving #12
          </med-status-badge>
          <med-status-badge variant="amber" ariaLabel="3 patients ahead of you">
            Next 3 Patients
          </med-status-badge>
          <med-status-badge variant="rose">Emergency Duty</med-status-badge>
          <med-status-badge variant="blue">Doctor Arrived</med-status-badge>
          <med-status-badge variant="purple">VIP Triage</med-status-badge>
          <med-status-badge variant="muted" [pulse]="false">Shift Ended</med-status-badge>
        </div>
      </section>
    </main>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ComponentShowcaseComponent {
  readonly theme = inject(ThemeService);

  readonly currentStatus = signal<HeroCardState>('WAITING');
  readonly currentAhead = signal<number>(2);

  setCardState(status: HeroCardState, ahead: number): void {
    this.currentStatus.set(status);
    this.currentAhead.set(ahead);
  }
}
