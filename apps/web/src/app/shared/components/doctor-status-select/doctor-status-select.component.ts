import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  HostListener,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';

export type DoctorOperationalStatus =
  'OPD_STARTED' | 'LUNCH_BREAK' | 'ON_ROUNDS' | 'EMERGENCY_DUTY';

export interface DoctorStatusOption {
  value: DoctorOperationalStatus;
  icon: string;
  label: string;
  tone: 'active' | 'break' | 'rounds' | 'emergency';
}

export const DOCTOR_STATUS_OPTIONS: DoctorStatusOption[] = [
  { value: 'OPD_STARTED', icon: '🟢', label: 'OPD Active', tone: 'active' },
  { value: 'LUNCH_BREAK', icon: '☕', label: 'On Break', tone: 'break' },
  { value: 'ON_ROUNDS', icon: '🏥', label: 'On Rounds', tone: 'rounds' },
  { value: 'EMERGENCY_DUTY', icon: '🚨', label: 'Emergency', tone: 'emergency' },
];

@Component({
  selector: 'med-doctor-status-select',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './doctor-status-select.component.html',
  styleUrl: './doctor-status-select.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DoctorStatusSelectComponent {
  private readonly elementRef = inject(ElementRef<HTMLElement>);

  readonly status = input.required<DoctorOperationalStatus>();
  readonly statusChange = output<DoctorOperationalStatus>();

  readonly isOpen = signal<boolean>(false);
  readonly options = DOCTOR_STATUS_OPTIONS;

  readonly selectedOption = computed(
    () => this.options.find(opt => opt.value === this.status()) ?? this.options[0],
  );

  toggleOpen(): void {
    this.isOpen.update(v => !v);
  }

  selectOption(value: DoctorOperationalStatus): void {
    this.isOpen.set(false);
    if (value !== this.status()) {
      this.statusChange.emit(value);
    }
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (!this.isOpen()) return;
    if (!this.elementRef.nativeElement.contains(event.target as Node)) {
      this.isOpen.set(false);
    }
  }

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    this.isOpen.set(false);
  }
}
