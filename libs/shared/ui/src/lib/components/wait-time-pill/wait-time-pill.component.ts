import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { CommonModule } from '@angular/common';

export type SessionState =
  | 'NOT_ARRIVED'
  | 'ARRIVED'
  | 'OPD_STARTED'
  | 'LUNCH_BREAK'
  | 'ON_ROUNDS'
  | 'EMERGENCY_DUTY'
  | 'CLOSED';

@Component({
  selector: 'med-wait-time-pill',
  imports: [CommonModule],
  templateUrl: './wait-time-pill.component.html',
  styleUrl: './wait-time-pill.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WaitTimePillComponent {
  /**
   * Estimated wait time display (e.g. '15–20' or 25)
   */
  readonly waitMins = input<string | number>('15–20');

  /**
   * Live operational session status of the doctor
   */
  readonly sessionStatus = input<SessionState>('OPD_STARTED');

  /**
   * Number of patients ahead
   */
  readonly tokensAhead = input<number>(0);

  /**
   * Whether patient is currently in consultation
   */
  readonly isServing = input<boolean>(false);

  /**
   * Compact sizing for search cards and rosters
   */
  readonly compact = input<boolean>(false);

  /**
   * Computed: Whether the doctor has paused the queue
   */
  readonly isPaused = computed(() => {
    const s = this.sessionStatus();
    return s === 'LUNCH_BREAK' || s === 'ON_ROUNDS' || s === 'EMERGENCY_DUTY';
  });

  /**
   * Computed: Contextual pause message for patients
   */
  readonly pauseInfo = computed(() => {
    switch (this.sessionStatus()) {
      case 'LUNCH_BREAK':
        return { icon: '☕', label: 'Doctor on Break (~15m)', variant: 'amber' };
      case 'ON_ROUNDS':
        return { icon: '🏥', label: 'Inpatient Rounds (~20m)', variant: 'blue' };
      case 'EMERGENCY_DUTY':
        return { icon: '🚨', label: 'Emergency Duty (Paused)', variant: 'rose' };
      case 'NOT_ARRIVED':
        return { icon: '⏳', label: 'Doctor Expected Soon', variant: 'muted' };
      case 'CLOSED':
        return { icon: '🔒', label: 'OPD Shift Ended', variant: 'muted' };
      default:
        return null;
    }
  });
}
