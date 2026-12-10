import {
  Component,
  ChangeDetectionStrategy,
  signal,
  computed,
  inject,
  OnInit,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { StatusBadgeComponent } from '@medical-proj/shared-ui';
import { AuthService, DiscoveryService } from '@medical-proj/shared-data-access';

export type RoomOperationalStatus = 'ACTIVE' | 'BREAK' | 'ROUNDS' | 'EMERGENCY' | 'OFFLINE';

export interface RoomPatient {
  tokenNumber: number;
  name: string;
  age: number;
  gender: string;
  phone: string;
  reason: string;
}

export interface DoctorRoomState {
  id: string;
  roomNumber: string;
  department: string;
  doctorName: string;
  qualification: string;
  status: RoomOperationalStatus;
  statusLabel: string;
  statusNote?: string;
  bookedCount: number;
  capacityLimit: number;
  currentPatient: RoomPatient | null;
  upcomingLine: RoomPatient[];
}

@Component({
  selector: 'med-receptionist-roster',
  imports: [CommonModule, FormsModule, StatusBadgeComponent],
  templateUrl: './receptionist-roster.component.html',
  styleUrl: './receptionist-roster.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReceptionistRosterComponent implements OnInit {
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);
  private readonly discovery = inject(DiscoveryService);

  // Clinic Identity
  readonly clinicName = 'Reception Desk';
  readonly deskName = 'Front Desk #01';

  // Filters and Search
  readonly searchQuery = signal<string>('');
  readonly isFilterExpanderOpen = signal<boolean>(false);
  readonly selectedStatusFilter = signal<string>('ALL');

  // Rooms State (populated from backend API; empty if no active sessions)
  readonly rooms = signal<DoctorRoomState[]>([]);

  ngOnInit(): void {
    const clinicId = this.auth.currentUser()?.clinicId;
    if (clinicId) {
      this.discovery.resolveClinicQr(clinicId).subscribe({
        next: res => {
          const clinic = res?.data;
          const docs = (clinic?.doctors ?? []) as Array<{
            id: string;
            user?: { name?: string };
            name?: string;
            department?: { name?: string };
            specialty?: string;
            qualifications?: string;
            dailyTokenCap?: number;
            status?: string;
          }>;
          this.rooms.set(
            docs.map((doc, idx) => ({
              id: doc.id,
              roomNumber: `ROOM ${idx + 1}`,
              department: (doc.department?.name ?? doc.specialty ?? 'GENERAL OPD').toUpperCase(),
              doctorName: doc.user?.name ?? doc.name ?? 'Doctor',
              qualification: doc.qualifications ?? 'MBBS',
              status: doc.status === 'ACTIVE' ? 'ACTIVE' : 'OFFLINE',
              statusLabel: doc.status === 'ACTIVE' ? 'OPD Active' : 'Scheduled',
              bookedCount: 0,
              capacityLimit: doc.dailyTokenCap ?? 40,
              currentPatient: null,
              upcomingLine: [],
            })),
          );
        },
      });
    }
  }

  // Computed Filtered Rooms
  readonly filteredRooms = computed(() => {
    const query = this.searchQuery().trim().toLowerCase();
    const filter = this.selectedStatusFilter();

    return this.rooms().filter(room => {
      // Status filter
      if (filter !== 'ALL' && room.status !== filter) {
        return false;
      }

      // Search query filter (matches doctor, dept, room, or patient name/token)
      if (!query) {
        return true;
      }

      const matchesDoctor = room.doctorName.toLowerCase().includes(query);
      const matchesDept = room.department.toLowerCase().includes(query);
      const matchesRoom = room.roomNumber.toLowerCase().includes(query);
      const matchesCurrentPatient = room.currentPatient
        ? room.currentPatient.name.toLowerCase().includes(query) ||
          room.currentPatient.tokenNumber.toString().includes(query) ||
          room.currentPatient.phone.includes(query)
        : false;
      const matchesUpcoming = room.upcomingLine.some(
        p =>
          p.name.toLowerCase().includes(query) ||
          p.tokenNumber.toString().includes(query) ||
          p.phone.includes(query),
      );

      return (
        matchesDoctor || matchesDept || matchesRoom || matchesCurrentPatient || matchesUpcoming
      );
    });
  });

  // Overview Metrics
  readonly totalWaitingCount = computed(() => {
    return this.rooms().reduce((acc, r) => acc + r.upcomingLine.length, 0);
  });

  readonly activeRoomsCount = computed(() => {
    return this.rooms().filter(r => r.status === 'ACTIVE').length;
  });

  // Filter Expander Toggle
  toggleFilterExpander(): void {
    this.isFilterExpanderOpen.update(open => !open);
  }

  setStatusFilter(status: string): void {
    this.selectedStatusFilter.set(status);
  }

  // Proxy Queue Actions
  proxyCallNext(roomId: string): void {
    this.rooms.update(list =>
      list.map(room => {
        if (room.id !== roomId) return room;
        if (room.upcomingLine.length === 0) {
          alert(`${room.doctorName}'s queue is currently empty.`);
          return room;
        }

        const nextList = [...room.upcomingLine];
        const nextPatient = nextList.shift() ?? null;

        return {
          ...room,
          status: 'ACTIVE',
          statusLabel: 'OPD Active',
          currentPatient: nextPatient,
          upcomingLine: nextList,
        };
      }),
    );
  }

  proxyAbsentPush5(roomId: string): void {
    this.rooms.update(list =>
      list.map(room => {
        if (room.id !== roomId) return room;
        if (!room.currentPatient) return room;

        const current = room.currentPatient;
        const nextList = [...room.upcomingLine];

        // Push 5 spots back or to end of line
        const insertIdx = Math.min(nextList.length, 4);
        nextList.splice(insertIdx, 0, current);

        const promotedPatient = nextList.shift() ?? null;

        return {
          ...room,
          currentPatient: promotedPatient,
          upcomingLine: nextList,
        };
      }),
    );
  }

  // Navigation CTAs
  openBookDrawer(): void {
    this.router.navigate(['/reception/walkin-booking']);
  }

  openProxyConsole(roomId: string): void {
    this.router.navigate(['/reception/proxy-queue'], { queryParams: { room: roomId } });
  }

  openCashLedger(): void {
    this.router.navigate(['/reception/cash-ledger']);
  }

  openNewSession(): void {
    this.router.navigate(['/sessions/new']);
  }

  broadcastClinicNotice(): void {
    alert(
      'Broadcasting audio/display announcement: "Dr. Ananya Iyer OPD will resume in 10 minutes in Room 3A."',
    );
  }
}
