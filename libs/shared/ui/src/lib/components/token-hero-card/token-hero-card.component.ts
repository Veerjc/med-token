import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { StatusBadgeComponent } from '../status-badge/status-badge.component';

export type HeroCardState = 'WAITING' | 'SERVING' | 'HELD' | 'COMPLETED' | 'CANCELLED' | 'SKIPPED';

@Component({
  selector: 'med-token-hero-card',
  standalone: true,
  imports: [CommonModule, StatusBadgeComponent],
  templateUrl: './token-hero-card.component.html',
  styleUrl: './token-hero-card.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TokenHeroCardComponent {
  /**
   * The token number (e.g. 14, or '#14')
   */
  readonly tokenNumber = input.required<number | string>();

  /**
   * Current queue state
   */
  readonly status = input<HeroCardState>('WAITING');

  /**
   * Number of patients ahead of this token
   */
  readonly tokensAhead = input<number>(0);

  /**
   * Estimated wait time range (e.g. '25–35' or '45') in minutes
   */
  readonly estimatedWaitMins = input<string | number>('15–20');

  /**
   * Doctor's name
   */
  readonly doctorName = input<string>('');

  /**
   * Assigned consultation room (e.g. 'Room 2B')
   */
  readonly roomNumber = input<string>('');

  /**
   * Clinic or hospital department name
   */
  readonly clinicName = input<string>('');

  /**
   * Unique booking / tracking ID
   */
  readonly bookingId = input<string>('');

  /**
   * ISO timestamp when consultation completed
   */
  readonly completedAt = input<string | null>(null);

  /**
   * Formatted completion time (e.g. '12:38 AM')
   */
  readonly formattedCompletedAt = computed(() => {
    const raw = this.completedAt();
    if (!raw) return '';
    const date = new Date(raw);
    if (Number.isNaN(date.getTime())) return raw;
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  });

  /**
   * Computed: Proactive 3-Patient Alert state
   */
  readonly isAmberAlert = computed(() => {
    const ahead = this.tokensAhead();
    return this.status() === 'WAITING' && ahead > 0 && ahead <= 3;
  });

  /**
   * Formatted token display (ensures leading '#' symbol)
   */
  readonly formattedToken = computed(() => {
    const raw = String(this.tokenNumber()).trim();
    return raw.startsWith('#') ? raw : `#${raw}`;
  });
}
