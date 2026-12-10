import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { IonContent, IonRefresher, IonRefresherContent, IonSpinner } from '@ionic/angular';
import { PatientBookingItem, TokensService } from '@medical-proj/shared-data-access';
import { StatusBadgeComponent } from '@medical-proj/shared-ui';

@Component({
  selector: 'app-mobile-patient-bookings',
  standalone: true,
  imports: [
    CommonModule,
    IonContent,
    IonRefresher,
    IonRefresherContent,
    IonSpinner,
    StatusBadgeComponent,
  ],
  templateUrl: './bookings.page.html',
  styleUrl: './bookings.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MobilePatientBookingsPage implements OnInit {
  private readonly tokensService = inject(TokensService);
  private readonly router = inject(Router);

  readonly isLoading = signal(true);
  readonly errorMessage = signal<string | null>(null);
  readonly upcoming = signal<PatientBookingItem[]>([]);
  readonly past = signal<PatientBookingItem[]>([]);
  readonly isPastExpanded = signal(false);
  readonly selectedPastBooking = signal<PatientBookingItem | null>(null);

  ngOnInit(): void {
    this.loadBookings();
  }

  loadBookings(event?: CustomEvent): void {
    if (!event) {
      this.isLoading.set(true);
    }
    this.errorMessage.set(null);
    this.tokensService.getMyBookings().subscribe({
      next: res => {
        this.upcoming.set(res.data?.upcoming ?? []);
        this.past.set(res.data?.past ?? []);
        this.isLoading.set(false);
        (event?.target as { complete?: () => void } | undefined)?.complete?.();
      },
      error: () => {
        this.errorMessage.set('Unable to load your bookings.');
        this.isLoading.set(false);
        (event?.target as { complete?: () => void } | undefined)?.complete?.();
      },
    });
  }

  openLiveTracking(trackingId: string): void {
    if (!trackingId) return;
    void this.router.navigate(['/track', trackingId]);
  }

  togglePastBookings(): void {
    this.isPastExpanded.update(v => !v);
  }

  openPastBookingDetails(item: PatientBookingItem): void {
    this.selectedPastBooking.set(item);
  }

  closePastBookingDetails(): void {
    this.selectedPastBooking.set(null);
  }

  goToSearch(): void {
    void this.router.navigate(['/search']);
  }

  formatAheadText(ahead: number, status: string): string {
    if (status === 'SERVING') return 'In Room Now';
    if (status === 'CALLED') return 'Called Now';
    if (ahead <= 0) return 'Next in line';
    return ahead === 1 ? '1 person ahead' : `${ahead} people ahead`;
  }
}
