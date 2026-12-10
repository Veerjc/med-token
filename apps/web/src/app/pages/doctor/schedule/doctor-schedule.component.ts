import { Component, ChangeDetectionStrategy, signal, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { FormsModule } from '@angular/forms';

export interface ShiftConfig {
  enabled: boolean;
  startTime: string;
  endTime: string;
  capacity: number;
  hours: number;
}

export interface PlannedHoliday {
  id: string;
  title: string;
  startDate: string;
  endDate: string;
  daysCount: number;
  status: string;
}

export interface EmergencyOverride {
  shiftName: string;
  date: string;
  reason: string;
  bookedPatientsCount: number;
  isBroadcastSent: boolean;
}

@Component({
  selector: 'med-doctor-schedule',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './doctor-schedule.component.html',
  styleUrl: './doctor-schedule.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DoctorScheduleComponent {
  private readonly router = inject(Router);

  // Days of Week
  readonly daysOfWeek = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  readonly selectedDays = signal<string[]>(['Mon', 'Tue', 'Wed', 'Thu', 'Fri']);

  // Shifts Configuration
  readonly morningShift = signal<ShiftConfig>({
    enabled: true,
    startTime: '09:00',
    endTime: '13:00',
    capacity: 40,
    hours: 4,
  });

  readonly eveningShift = signal<ShiftConfig>({
    enabled: true,
    startTime: '17:00',
    endTime: '21:00',
    capacity: 35,
    hours: 4,
  });

  // Dynamic slot velocity calculation (mins/token)
  readonly morningSlotMins = computed(() => {
    const shift = this.morningShift();
    if (shift.capacity <= 0) return 0;
    return Math.round(((shift.hours * 60) / shift.capacity) * 10) / 10;
  });

  readonly eveningSlotMins = computed(() => {
    const shift = this.eveningShift();
    if (shift.capacity <= 0) return 0;
    return Math.round(((shift.hours * 60) / shift.capacity) * 10) / 10;
  });

  // Planned Holidays
  readonly holidays = signal<PlannedHoliday[]>([
    {
      id: 'hol-1',
      title: 'Winter Cardiology Conference',
      startDate: '2026-12-24',
      endDate: '2026-12-26',
      daysCount: 3,
      status: 'All Shifts Blocked • 0 Tokens Booked',
    },
  ]);

  readonly newHolidayTitle = signal<string>('');
  readonly newHolidayStart = signal<string>('');
  readonly newHolidayEnd = signal<string>('');
  readonly showHolidayModal = signal<boolean>(false);

  // Emergency Override
  readonly emergency = signal<EmergencyOverride>({
    shiftName: 'Tomorrow Evening OPD (26 Nov)',
    date: '2026-11-26',
    reason: 'Emergency Surgery at Sahyadri Super Specialty Hospital',
    bookedPatientsCount: 8,
    isBroadcastSent: false,
  });

  readonly saveSuccessMessage = signal<string | null>(null);
  readonly isDirty = signal<boolean>(false);
  readonly capacityPresets = [10, 20, 50, 100, 200];

  // Collapsible Sections (false = expanded, true = collapsed)
  readonly collapsedSections = signal<Record<string, boolean>>({});

  isSectionCollapsed(key: string): boolean {
    return !!this.collapsedSections()[key];
  }

  toggleSection(key: string): void {
    this.collapsedSections.update(curr => ({ ...curr, [key]: !curr[key] }));
  }

  setCapacityValue(shift: 'morning' | 'evening', value: number): void {
    const clamped = Math.max(1, Number(value) || 0);
    if (shift === 'morning') {
      this.morningShift.update(s => ({ ...s, capacity: clamped }));
    } else {
      this.eveningShift.update(s => ({ ...s, capacity: clamped }));
    }
    this.isDirty.set(true);
  }

  canDeactivate(): boolean {
    if (!this.isDirty()) return true;
    const wantSave = confirm('Do you want to save?');
    if (wantSave) {
      this.saveSchedule();
    } else {
      this.isDirty.set(false);
    }
    return true;
  }

  // Day Selection
  toggleDay(day: string): void {
    this.selectedDays.update(days =>
      days.includes(day) ? days.filter(d => d !== day) : [...days, day],
    );
    this.isDirty.set(true);
  }

  // Shift Toggles
  toggleMorningShift(): void {
    this.morningShift.update(s => ({ ...s, enabled: !s.enabled }));
    this.isDirty.set(true);
  }

  toggleEveningShift(): void {
    this.eveningShift.update(s => ({ ...s, enabled: !s.enabled }));
    this.isDirty.set(true);
  }

  // Capacity Stepper
  adjustCapacity(shiftType: 'morning' | 'evening', delta: number): void {
    if (shiftType === 'morning') {
      this.morningShift.update(s => ({
        ...s,
        capacity: Math.max(5, s.capacity + delta),
      }));
    } else {
      this.eveningShift.update(s => ({
        ...s,
        capacity: Math.max(5, s.capacity + delta),
      }));
    }
  }

  // Holiday Management
  openHolidayModal(): void {
    this.showHolidayModal.set(true);
  }

  closeHolidayModal(): void {
    this.showHolidayModal.set(false);
    this.newHolidayTitle.set('');
    this.newHolidayStart.set('');
    this.newHolidayEnd.set('');
  }

  addHoliday(): void {
    const title = this.newHolidayTitle().trim();
    const start = this.newHolidayStart();
    const end = this.newHolidayEnd() || start;

    if (!title || !start) {
      return;
    }

    const newHol: PlannedHoliday = {
      id: `hol-${Date.now()}`,
      title,
      startDate: start,
      endDate: end,
      daysCount: 2,
      status: 'All Shifts Blocked • 0 Tokens Booked',
    };

    this.holidays.update(list => [...list, newHol]);
    this.closeHolidayModal();
  }

  removeHoliday(id: string): void {
    this.holidays.update(list => list.filter(h => h.id !== id));
  }

  // Emergency Override Broadcast
  sendEmergencyBroadcast(): void {
    this.emergency.update(e => ({ ...e, isBroadcastSent: true }));
  }

  // Navigation and Save
  backToDashboard(): void {
    this.router.navigate(['/doctor/dashboard']);
  }

  saveSchedule(): void {
    this.isDirty.set(false);
    this.saveSuccessMessage.set('Weekly timetable and holiday schedule synced successfully!');
    setTimeout(() => {
      this.saveSuccessMessage.set(null);
    }, 3000);
  }
}
