import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { IonContent } from '@ionic/angular';
import { AuthService, TokensService } from '@medical-proj/shared-data-access';

@Component({
  selector: 'app-mobile-reception-proxy-queue',
  standalone: true,
  imports: [CommonModule, IonContent],
  templateUrl: './proxy-queue.page.html',
  styleUrl: './proxy-queue.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MobileReceptionProxyQueuePage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly auth = inject(AuthService);
  private readonly tokens = inject(TokensService);
  private readonly router = inject(Router);

  readonly list = signal<
    Array<{ id: string; tokenNumber: number; patientName: string; status: string }>
  >([]);

  ngOnInit(): void {
    const sessId = this.route.snapshot.queryParamMap.get('sessionId');
    if (sessId) {
      this.load(sessId);
    } else {
      this.auth.getActiveSessions().subscribe({
        next: res => {
          const first = res.data?.[0]?.['id'];
          if (first) this.load(String(first));
        },
      });
    }
  }

  private load(sessionId: string): void {
    this.tokens.getSessionTokens(sessionId).subscribe({
      next: res => {
        const raw = (Array.isArray(res?.data) ? res.data : (res?.data?.tokens ?? [])) as Array<
          Record<string, unknown>
        >;
        this.list.set(
          raw.map(t => ({
            id: String(t['id'] || ''),
            tokenNumber: Number(t['tokenNumber'] || 0),
            patientName: String(t['patientName'] || 'Patient'),
            status: String(t['status'] || 'BOOKED'),
          })),
        );
      },
    });
  }

  goBooking(): void {
    void this.router.navigate(['/reception/walkin-booking']);
  }
}
