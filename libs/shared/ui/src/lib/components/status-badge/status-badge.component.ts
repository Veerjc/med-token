import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export type StatusBadgeVariant = 'emerald' | 'amber' | 'rose' | 'blue' | 'purple' | 'muted';

@Component({
  selector: 'med-status-badge',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './status-badge.component.html',
  styleUrl: './status-badge.component.scss',
})
export class StatusBadgeComponent {
  /**
   * Color semantic variant
   */
  readonly variant = input<StatusBadgeVariant>('emerald');

  /**
   * Whether the status dot should pulse
   */
  readonly pulse = input<boolean>(true);

  /**
   * Optional direct text label (or use <ng-content>)
   */
  readonly label = input<string>('');

  /**
   * Optional dedicated accessibility label for screen readers
   */
  readonly ariaLabel = input<string>('');
}
