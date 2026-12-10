import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonContent } from '@ionic/angular';

@Component({
  selector: 'app-mobile-doctor-schedule',
  standalone: true,
  imports: [CommonModule, FormsModule, IonContent],
  templateUrl: './schedule.page.html',
  styleUrl: './schedule.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MobileDoctorSchedulePage {
  readonly showModal = signal(false);
  readonly leaveTitle = signal('');
  readonly leaveStart = signal('');
  readonly leaveEnd = signal('');
  readonly emergencyPaused = signal(false);
  readonly leaves = signal<Array<{ title: string; start: string; end: string }>>([]);

  days = [
    { label: 'Mon', active: true },
    { label: 'Tue', active: true },
    { label: 'Wed', active: true },
    { label: 'Thu', active: true },
    { label: 'Fri', active: true },
    { label: 'Sat', active: true },
    { label: 'Sun', active: false },
  ];

  toggleDay(label: string): void {
    this.days = this.days.map(d => (d.label === label ? { ...d, active: !d.active } : d));
  }

  addLeave(): void {
    if (!this.leaveTitle().trim()) return;
    this.leaves.update(prev => [
      ...prev,
      { title: this.leaveTitle().trim(), start: this.leaveStart(), end: this.leaveEnd() },
    ]);
    this.leaveTitle.set('');
    this.showModal.set(false);
  }
}
