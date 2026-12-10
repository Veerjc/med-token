import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { IonContent } from '@ionic/angular';
import { AuthService } from '@medical-proj/shared-data-access';

@Component({
  selector: 'app-mobile-reception-roster',
  standalone: true,
  imports: [CommonModule, IonContent],
  templateUrl: './roster.page.html',
  styleUrl: './roster.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MobileReceptionRosterPage implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly sessions = signal<
    Array<{
      id: string;
      doctorName: string;
      clinicName: string;
      sessionType: string;
      status: string;
    }>
  >([]);

  ngOnInit(): void {
    const clinicId = this.auth.currentUser()?.clinicId || undefined;
    this.auth.getActiveSessions({ clinicId }).subscribe({
      next: res => {
        const raw = res.data ?? [];
        this.sessions.set(
          raw.map(s => {
            const doc = s['doctor'] as { user?: { name?: string } } | undefined;
            const clinic = s['clinic'] as { name?: string } | undefined;
            return {
              id: String(s['id'] || ''),
              doctorName: doc?.user?.name || 'Attending Doctor',
              clinicName: clinic?.name || 'OPD Clinic',
              sessionType: String(s['sessionType'] || 'MORNING'),
              status: String(s['status'] || 'OPD_STARTED'),
            };
          }),
        );
      },
    });
  }

  goWalkIn(): void {
    void this.router.navigate(['/reception/walkin-booking']);
  }

  openProxy(sessionId: string): void {
    void this.router.navigate(['/reception/proxy-queue'], { queryParams: { sessionId } });
  }
}
