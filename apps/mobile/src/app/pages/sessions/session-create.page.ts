import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonContent } from '@ionic/angular';
import { AuthService } from '@medical-proj/shared-data-access';

@Component({
  selector: 'app-mobile-session-create',
  standalone: true,
  imports: [CommonModule, FormsModule, IonContent],
  templateUrl: './session-create.page.html',
  styleUrl: './session-create.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MobileSessionCreatePage implements OnInit {
  private readonly auth = inject(AuthService);

  readonly clinics = signal<Array<{ id: string; name: string }>>([]);
  readonly doctors = signal<Array<{ id: string; name: string }>>([]);
  readonly activeSessions = signal<Array<{ id: string; sessionType: string; date: string }>>([]);
  readonly clinicId = signal('');
  readonly doctorId = signal('');
  readonly date = signal(new Date().toISOString().slice(0, 10));
  readonly sessionType = signal<'MORNING' | 'AFTERNOON' | 'EVENING' | 'NIGHT'>('MORNING');
  readonly statusMessage = signal<string | null>(null);

  ngOnInit(): void {
    this.auth.getMasterDirectory().subscribe({
      next: res => {
        const cList = (res.data?.clinics ?? []) as Array<{ id: string; name: string }>;
        const dList = (res.data?.doctors ?? []) as Array<{ id: string; name: string }>;
        this.clinics.set(cList);
        this.doctors.set(dList);
        if (cList[0]) this.clinicId.set(cList[0].id);
        if (dList[0]) this.doctorId.set(dList[0].id);
      },
    });
    this.loadActive();
  }

  loadActive(): void {
    this.auth.getActiveSessions().subscribe({
      next: res => {
        this.activeSessions.set(
          (res.data ?? []).map(s => ({
            id: String(s['id'] || ''),
            sessionType: String(s['sessionType'] || 'MORNING'),
            date: String(s['date'] || ''),
          })),
        );
      },
    });
  }

  openSession(): void {
    if (!this.clinicId() || !this.doctorId()) return;
    this.auth
      .openSession({
        clinicId: this.clinicId(),
        doctorId: this.doctorId(),
        date: this.date(),
        sessionType: this.sessionType(),
      })
      .subscribe({
        next: () => {
          this.statusMessage.set('OPD session opened!');
          this.loadActive();
        },
        error: err => {
          this.statusMessage.set(err?.error?.message || 'Unable to open session.');
        },
      });
  }
}
