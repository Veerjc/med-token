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
import { DiscoveryService, AuthService } from '@medical-proj/shared-data-access';
import {
  getSessionTimingState,
  ThemeService,
  WaitTimePillComponent,
} from '@medical-proj/shared-ui';

export interface DoctorSearchResult {
  id: string;
  slug: string;
  name: string;
  specialty: string;
  experienceYears: number;
  clinicName: string;
  clinicAddress: string;
  distanceKm: number;
  consultationFee: number;
  servingToken: number;
  waitingCount: number;
  estimatedWaitMins: string;
  sessionStatus: 'OPD_STARTED' | 'LUNCH_BREAK' | 'NOT_ARRIVED';
  hasUpcomingSession: boolean;
}

@Component({
  selector: 'med-patient-search',
  imports: [CommonModule, FormsModule, WaitTimePillComponent],
  templateUrl: './patient-search.component.html',
  styleUrl: './patient-search.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PatientSearchComponent implements OnInit {
  private readonly router = inject(Router);
  private readonly discovery = inject(DiscoveryService);
  readonly authService = inject(AuthService);
  readonly theme = inject(ThemeService);

  readonly searchQuery = signal<string>('');
  readonly selectedCity = signal<string>('Bangalore, KA');
  readonly selectedSpecialty = signal<string | null>(null);
  readonly filterLiveOnly = signal<boolean>(false);
  readonly isLoading = signal<boolean>(false);

  // Specialty Chips
  readonly specialties = [
    { id: 'Cardiology', label: 'Cardiology', icon: '🫀' },
    { id: 'Pediatrics', label: 'Pediatrics', icon: '👶' },
    { id: 'General Medicine', label: 'Gen Medicine', icon: '🩺' },
    { id: 'Orthopedics', label: 'Orthopedics', icon: '🦴' },
    { id: 'Dermatology', label: 'Dermatology', icon: '🧬' },
    { id: 'Dental', label: 'Dental Care', icon: '🦷' },
  ];

  // Live Doctor Directory (populated from DiscoveryService)
  readonly allDoctors = signal<DoctorSearchResult[]>([]);

  // Reactive Filtered Results
  readonly filteredDoctors = computed(() => {
    const q = this.searchQuery().toLowerCase().trim();
    const spec = this.selectedSpecialty();
    const liveOnly = this.filterLiveOnly();

    return this.allDoctors().filter(doc => {
      // 1. Text Search matching
      const matchesText =
        !q ||
        doc.name.toLowerCase().includes(q) ||
        doc.specialty.toLowerCase().includes(q) ||
        doc.clinicName.toLowerCase().includes(q);

      // 2. Specialty filter
      const matchesSpec = !spec || doc.specialty === spec;

      // 3. Live OPD filter
      const matchesLive = !liveOnly || doc.sessionStatus === 'OPD_STARTED';

      return matchesText && matchesSpec && matchesLive;
    });
  });

  ngOnInit(): void {
    this.executeSearch();
  }

  onSearchInput(text: string): void {
    this.searchQuery.set(text);
  }

  toggleSpecialty(specId: string): void {
    this.selectedSpecialty.update(curr => (curr === specId ? null : specId));
  }

  toggleLiveFilter(): void {
    this.filterLiveOnly.update(v => !v);
  }

  executeSearch(): void {
    this.isLoading.set(true);
    this.discovery
      .search({
        query: this.searchQuery() || undefined,
        specialization: this.selectedSpecialty() || undefined,
      })
      .subscribe({
        next: res => {
          if (res.data?.length) {
            const mapped: DoctorSearchResult[] = res.data.map(
              (item: {
                id: string;
                doctorQrSlug?: string;
                specialization?: string;
                experienceYears?: number;
                consultationFee?: number;
                user?: { name?: string };
                clinic?: { name?: string; clinicQrSlug?: string; city?: string };
                sessions?: Array<{
                  status?: string;
                  startTime?: string;
                  endTime?: string;
                  currentServingTokenNumber?: number;
                  waitingCount?: number;
                  bookedCount?: number;
                  rollingAvgDurationSeconds?: number;
                }>;
              }) => {
                const sessions = item.sessions ?? [];
                const upcoming = sessions.filter(
                  s => getSessionTimingState(s.startTime, s.endTime, s.status) !== 'ENDED',
                );
                const activeSession = upcoming[0] ?? sessions[0];
                const hasUpcomingSession = upcoming.length > 0;
                const waiting = activeSession?.waitingCount ?? activeSession?.bookedCount ?? 0;
                const avgMins = Math.round((activeSession?.rollingAvgDurationSeconds || 600) / 60);
                return {
                  id: item.id,
                  slug: item.doctorQrSlug || item.clinic?.clinicQrSlug || item.id,
                  name: item.user?.name || 'Doctor',
                  specialty: item.specialization || 'General Medicine',
                  experienceYears: item.experienceYears ?? 0,
                  clinicName: item.clinic?.name || '',
                  clinicAddress: item.clinic?.city || '',
                  distanceKm: 0,
                  consultationFee: Number(item.consultationFee ?? 0),
                  servingToken: activeSession?.currentServingTokenNumber ?? 0,
                  waitingCount: waiting,
                  estimatedWaitMins: hasUpcomingSession
                    ? `~${waiting * avgMins} mins`
                    : 'No OPD Today',
                  sessionStatus:
                    (activeSession?.status as DoctorSearchResult['sessionStatus']) || 'NOT_ARRIVED',
                  hasUpcomingSession,
                };
              },
            );
            this.allDoctors.set(mapped);
          }
          this.isLoading.set(false);
        },
        error: () => {
          this.isLoading.set(false);
        },
      });
  }

  bookDoctor(slug: string): void {
    this.router.navigate(['/book', slug]);
  }

  logout(): void {
    this.authService.logout();
    this.router.navigate(['/login']);
  }

  goToLogin(): void {
    this.router.navigate(['/login']);
  }
}
