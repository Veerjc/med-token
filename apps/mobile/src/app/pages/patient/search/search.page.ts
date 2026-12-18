import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { IonContent, IonSpinner } from '@ionic/angular';
import { Subject, debounceTime, distinctUntilChanged } from 'rxjs';
import { DiscoveryService } from '@medical-proj/shared-data-access';
import { getSessionTimingState, WaitTimePillComponent } from '@medical-proj/shared-ui';

export interface MobileSearchDoctor {
  id: string;
  name: string;
  specialty: string;
  experienceYears: number;
  clinicName: string;
  clinicAddress: string;
  city: string;
  fee: number;
  slug: string;
  sessionStatus: 'OPD_STARTED' | 'LUNCH_BREAK' | 'NOT_ARRIVED';
  servingToken: number;
  waitingCount: number;
  estimatedWaitMins: number;
  hasUpcomingSession: boolean;
}

const SPECIALTY_CHIPS = [
  { id: 'ALL', icon: '🩺', label: 'All' },
  { id: 'Cardiology', icon: '❤️', label: 'Cardiology' },
  { id: 'General Medicine', icon: '🌡️', label: 'General Medicine' },
  { id: 'Dental', icon: '🦷', label: 'Dental' },
  { id: 'Pediatrics', icon: '👶', label: 'Pediatrics' },
  { id: 'Dermatology', icon: '✨', label: 'Dermatology' },
  { id: 'Orthopedics', icon: '🦴', label: 'Orthopedics' },
];

@Component({
  selector: 'app-mobile-patient-search',
  standalone: true,
  imports: [CommonModule, FormsModule, IonContent, IonSpinner, WaitTimePillComponent],
  templateUrl: './search.page.html',
  styleUrl: './search.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MobilePatientSearchPage implements OnInit {
  private readonly discovery = inject(DiscoveryService);
  private readonly router = inject(Router);
  private readonly query$ = new Subject<string>();

  readonly selectedCity = signal('Bengaluru');
  readonly query = signal('');
  readonly selectedSpecialty = signal('ALL');
  readonly filterLiveOnly = signal(false);
  readonly isLoading = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly doctors = signal<MobileSearchDoctor[]>([]);
  readonly specialties = SPECIALTY_CHIPS;

  readonly filteredDoctors = computed(() => {
    const spec = this.selectedSpecialty();
    const liveOnly = this.filterLiveOnly();
    return this.doctors().filter(d => {
      if (spec !== 'ALL' && !d.specialty.toLowerCase().includes(spec.toLowerCase())) {
        return false;
      }
      if (liveOnly && d.sessionStatus !== 'OPD_STARTED') {
        return false;
      }
      return true;
    });
  });

  ngOnInit(): void {
    this.query$.pipe(debounceTime(300), distinctUntilChanged()).subscribe(q => this.runSearch(q));
    this.runSearch('');
  }

  onSearchChange(value: string): void {
    this.query.set(value || '');
    this.query$.next(value || '');
  }

  toggleSpecialty(id: string): void {
    this.selectedSpecialty.set(this.selectedSpecialty() === id ? 'ALL' : id);
  }

  toggleLiveFilter(): void {
    this.filterLiveOnly.update(v => !v);
  }

  runSearch(q: string): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);
    this.discovery.search({ query: q.trim() || undefined }).subscribe({
      next: res => {
        const raw = (res.data?.doctors ?? res.data ?? []) as Array<Record<string, unknown>>;
        const mapped: MobileSearchDoctor[] = raw.map(d => {
          const user = d['user'] as { name?: string } | undefined;
          const dept = d['department'] as { name?: string } | undefined;
          const clinic = d['clinic'] as
            { name?: string; address?: string; city?: string; clinicQrSlug?: string } | undefined;
          const sessions = (d['sessions'] as Array<Record<string, unknown>>) ?? [];
          const upcoming = sessions.filter(
            s =>
              getSessionTimingState(
                s['startTime'] as string | undefined,
                s['endTime'] as string | undefined,
                s['status'] as string | undefined,
              ) !== 'ENDED',
          );
          const hasUpcomingSession = upcoming.length > 0;
          const activeSess = upcoming[0] ?? sessions[0];
          const rawName = String(user?.name || d['name'] || 'Attending Doctor');
          const statusRaw = String(
            activeSess?.['status'] || (sessions.length > 0 ? 'OPD_STARTED' : 'NOT_ARRIVED'),
          );
          const sessionStatus: 'OPD_STARTED' | 'LUNCH_BREAK' | 'NOT_ARRIVED' =
            statusRaw === 'LUNCH_BREAK'
              ? 'LUNCH_BREAK'
              : statusRaw === 'OPD_STARTED'
                ? 'OPD_STARTED'
                : 'NOT_ARRIVED';
          const waitingCount = Number(activeSess?.['waitingCount'] ?? d['waitingCount'] ?? 0);
          return {
            id: String(d['id'] || ''),
            name: rawName.startsWith('Dr.') ? rawName : `Dr. ${rawName}`,
            specialty: String(dept?.name || d['specialty'] || 'General Medicine'),
            experienceYears: Number(d['experienceYears'] || 8),
            clinicName: String(clinic?.name || 'OPD Clinic'),
            clinicAddress: String(clinic?.address || ''),
            city: String(clinic?.city || ''),
            fee: Number(d['consultationFee'] || 500),
            slug: String(d['id'] || clinic?.clinicQrSlug || ''),
            sessionStatus,
            servingToken: Number(activeSess?.['currentServingTokenNumber'] ?? 0),
            waitingCount,
            estimatedWaitMins: Number(activeSess?.['estimatedWaitMinutes'] ?? waitingCount * 10),
            hasUpcomingSession,
          };
        });
        if (mapped[0]?.city) {
          this.selectedCity.set(mapped[0].city);
        }
        this.doctors.set(mapped);
        this.isLoading.set(false);
      },
      error: () => {
        this.errorMessage.set('Unable to load doctors. Tap retry.');
        this.isLoading.set(false);
      },
    });
  }

  bookDoctor(slug: string): void {
    if (!slug) return;
    void this.router.navigate(['/book', slug]);
  }
}
