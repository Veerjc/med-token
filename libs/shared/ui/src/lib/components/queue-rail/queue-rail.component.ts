import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'med-queue-rail',
  imports: [CommonModule],
  templateUrl: './queue-rail.component.html',
  styleUrl: './queue-rail.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class QueueRailComponent {
  /**
   * The token currently inside consultation with the doctor (e.g. 8 or '#08')
   */
  readonly servingToken = input<number | string | null>(null);

  /**
   * The patient's own token number (e.g. 14 or '#14')
   */
  readonly myToken = input.required<number | string>();

  /**
   * Number of patients ahead of the current user
   */
  readonly tokensAhead = input<number>(0);

  /**
   * Whether the patient is currently in consultation
   */
  readonly isServing = input<boolean>(false);

  /**
   * Computed: Proactive 3-Patient Alert condition
   */
  readonly isAmberAlert = computed(() => {
    const ahead = this.tokensAhead();
    return !this.isServing() && ahead > 0 && ahead <= 3;
  });

  /**
   * Formatted serving token string
   */
  readonly formattedServing = computed(() => {
    const s = this.servingToken();
    if (s === null || s === undefined) return '--';
    const str = String(s).trim();
    return str.startsWith('#') ? str : `#${str.padStart(2, '0')}`;
  });

  /**
   * Formatted user's token string
   */
  readonly formattedMine = computed(() => {
    const m = String(this.myToken()).trim();
    return m.startsWith('#') ? m : `#${m.padStart(2, '0')}`;
  });

  /**
   * Array of avatar items to render in center queue (capped at 5 for clean mobile display)
   */
  readonly visibleAvatars = computed(() => {
    const ahead = Math.max(0, this.tokensAhead());
    const count = Math.min(ahead, 5);
    return Array.from({ length: count }, (_, i) => i);
  });

  /**
   * Excess count when more than 5 patients are ahead
   */
  readonly excessCount = computed(() => {
    return Math.max(0, this.tokensAhead() - 5);
  });
}
