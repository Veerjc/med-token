import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonContent } from '@ionic/angular';
import { AuthService, TokensService } from '@medical-proj/shared-data-access';
import { QrCodeComponent } from '../../../shared/components/qr-code/qr-code.component';

@Component({
  selector: 'app-mobile-reception-walkin-booking',
  standalone: true,
  imports: [CommonModule, FormsModule, IonContent, QrCodeComponent],
  templateUrl: './walkin-booking.page.html',
  styleUrl: './walkin-booking.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MobileReceptionWalkinBookingPage implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly tokens = inject(TokensService);

  readonly phone = signal('');
  readonly patientName = signal('');
  readonly sessionId = signal('');
  readonly paymentMode = signal<'CASH' | 'UPI_QR'>('CASH');
  readonly showCashConfirm = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly issuedTokenNumber = signal(0);
  readonly issuedTrackingId = signal('');
  readonly sessions = signal<Array<{ id: string; label: string }>>([]);

  ngOnInit(): void {
    this.auth.getActiveSessions().subscribe({
      next: res => {
        const mapped = (res.data ?? []).map(s => {
          const doc = s['doctor'] as { user?: { name?: string } } | undefined;
          return {
            id: String(s['id'] || ''),
            label: `${doc?.user?.name || 'Doctor'} (${String(s['sessionType'] || 'OPD')})`,
          };
        });
        this.sessions.set(mapped);
        if (mapped[0]) this.sessionId.set(mapped[0].id);
      },
    });
  }

  onSubmitClick(): void {
    if (this.phone().replace(/\D/g, '').length !== 10 || !this.sessionId()) {
      this.errorMessage.set('Enter a valid 10-digit phone number and select a session.');
      return;
    }
    this.errorMessage.set(null);
    if (this.paymentMode() === 'CASH') {
      this.showCashConfirm.set(true);
      return;
    }
    this.submitBooking();
  }

  submitBooking(): void {
    this.showCashConfirm.set(false);
    this.tokens
      .counterBookToken({
        sessionId: this.sessionId(),
        patientPhone: `+91${this.phone().replace(/\D/g, '')}`,
        patientName: this.patientName().trim() || 'Guest Patient',
        paymentMode: this.paymentMode(),
      })
      .subscribe({
        next: res => {
          this.issuedTokenNumber.set(Number(res.data?.tokenNumber || 0));
          this.issuedTrackingId.set(String(res.data?.universalTrackingId || ''));
        },
        error: err => {
          this.errorMessage.set(err?.error?.message || 'Booking failed.');
        },
      });
  }

  resetForm(): void {
    this.issuedTrackingId.set('');
    this.issuedTokenNumber.set(0);
    this.phone.set('');
    this.patientName.set('');
  }
}
