import { Component, ChangeDetectionStrategy, signal, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { StatusBadgeComponent } from '@medical-proj/shared-ui';

export interface ActiveConsultationPatient {
  tokenNumber: number;
  name: string;
  age: number;
  gender: string;
  category: string;
  bp: string;
  sugar: string;
  elapsedMinutes: number;
}

export interface WaitingQueuePatient {
  tokenNumber: number;
  name: string;
  age: number;
  gender: string;
  reason: string;
  triageStatus: 'READY' | 'PENDING_VITALS' | 'URGENT';
}

export interface LabHoldPatient {
  tokenNumber: number;
  name: string;
  testDescription: string;
  holdingSince: string;
}

@Component({
  selector: 'med-receptionist-proxy-queue',
  imports: [CommonModule, StatusBadgeComponent],
  templateUrl: './receptionist-proxy-queue.component.html',
  styleUrl: './receptionist-proxy-queue.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReceptionistProxyQueueComponent {
  private readonly router = inject(Router);

  // Room & Doctor Identity
  readonly clinicName = 'City Heart & Multispecialty Clinic';
  readonly roomNumber = 'ROOM 1A';
  readonly doctorName = 'Dr. Sarah Jenkins';
  readonly specialty = 'Cardiology';
  readonly doctorStatus = signal<'ACTIVE' | 'BREAK' | 'ROUNDS'>('ACTIVE');

  // 1. Current Active in Consultation Room
  readonly currentPatient = signal<ActiveConsultationPatient | null>({
    tokenNumber: 14,
    name: 'Rajesh Kumar',
    age: 48,
    gender: 'M',
    category: 'Follow-up Consultation',
    bp: '130/85',
    sugar: '110 mg/dL',
    elapsedMinutes: 6,
  });

  // 2. Waiting Lounge Line
  readonly waitingLine = signal<WaitingQueuePatient[]>([
    {
      tokenNumber: 15,
      name: 'Sunita More',
      age: 34,
      gender: 'F',
      reason: 'BP Review',
      triageStatus: 'READY',
    },
    {
      tokenNumber: 16,
      name: 'Amit Patil',
      age: 52,
      gender: 'M',
      reason: 'Chest Pain / ECG',
      triageStatus: 'URGENT',
    },
    {
      tokenNumber: 17,
      name: 'Pooja Deshmukh',
      age: 29,
      gender: 'F',
      reason: 'Routine Health Check',
      triageStatus: 'READY',
    },
    {
      tokenNumber: 18,
      name: 'Kavita Rao',
      age: 41,
      gender: 'F',
      reason: 'Lipid Profile Review',
      triageStatus: 'PENDING_VITALS',
    },
    {
      tokenNumber: 19,
      name: 'Ganesh Naik',
      age: 60,
      gender: 'M',
      reason: 'Palpitations',
      triageStatus: 'READY',
    },
    {
      tokenNumber: 20,
      name: 'Snehal Shinde',
      age: 26,
      gender: 'F',
      reason: 'General Checkup',
      triageStatus: 'READY',
    },
  ]);

  // 3. Hold & Lab Review Tray
  readonly holdTray = signal<LabHoldPatient[]>([
    {
      tokenNumber: 9,
      name: 'Vikram Malhotra',
      testDescription: 'Fasting Blood Sugar Test',
      holdingSince: '12m ago',
    },
    {
      tokenNumber: 11,
      name: 'Ananya Shinde',
      testDescription: '12-Lead ECG Review',
      holdingSince: '5m ago',
    },
  ]);

  // Total Completed Today
  readonly completedCount = signal<number>(13);
  readonly lastAnnouncementMessage = signal<string | null>(null);

  readonly nextUpToken = computed(() => {
    const line = this.waitingLine();
    return line.length > 0 ? line[0].tokenNumber : null;
  });

  // Active Patient Actions
  doneAndCallNext(): void {
    const line = [...this.waitingLine()];
    if (line.length === 0) {
      this.currentPatient.set(null);
      this.triggerAnnouncement('Queue is empty! All patients have been served.');
      return;
    }

    const next = line.shift();
    if (!next) return;

    this.waitingLine.set(line);
    this.completedCount.update(c => c + 1);

    this.currentPatient.set({
      tokenNumber: next.tokenNumber,
      name: next.name,
      age: next.age,
      gender: next.gender,
      category: next.reason,
      bp: '120/80',
      sugar: '105 mg/dL',
      elapsedMinutes: 0,
    });

    this.triggerAnnouncement(
      `Ding-Dong! Token #${next.tokenNumber}, ${next.name}, please proceed to Room 1A.`,
    );
  }

  chimeRecall(): void {
    const cur = this.currentPatient();
    if (!cur) return;
    this.triggerAnnouncement(
      `Ding-Dong! RECALL: Token #${cur.tokenNumber}, ${cur.name}, Doctor is waiting in Room 1A.`,
    );
  }

  sendToLab(): void {
    const cur = this.currentPatient();
    if (!cur) return;

    const labItem: LabHoldPatient = {
      tokenNumber: cur.tokenNumber,
      name: cur.name,
      testDescription: 'Stat Lab Test (Blood / ECG)',
      holdingSince: 'Just now',
    };

    this.holdTray.update(tray => [...tray, labItem]);
    this.triggerAnnouncement(
      `Token #${cur.tokenNumber} sent to clinic laboratory. Calling next patient.`,
    );
    this.doneAndCallNext();
  }

  absentPush5Active(): void {
    const cur = this.currentPatient();
    if (!cur) return;

    const skipped: WaitingQueuePatient = {
      tokenNumber: cur.tokenNumber,
      name: cur.name,
      age: cur.age,
      gender: cur.gender,
      reason: cur.category,
      triageStatus: 'READY',
    };

    const line = [...this.waitingLine()];
    const insertIdx = Math.min(line.length, 4);
    line.splice(insertIdx, 0, skipped);
    this.waitingLine.set(line);

    this.triggerAnnouncement(`Token #${cur.tokenNumber} marked absent. Pushed 5 spots down queue.`);
    this.doneAndCallNext();
  }

  // Waiting Queue Actions
  priorityBump(tokenNumber: number): void {
    const line = [...this.waitingLine()];
    const idx = line.findIndex(p => p.tokenNumber === tokenNumber);
    if (idx <= 0) return; // Already at top or not found

    const [patient] = line.splice(idx, 1);
    patient.triageStatus = 'URGENT';
    line.unshift(patient);
    this.waitingLine.set(line);

    this.triggerAnnouncement(
      `Priority Bump: Token #${patient.tokenNumber} moved to front of line for medical triage.`,
    );
  }

  push5Waiting(tokenNumber: number): void {
    const line = [...this.waitingLine()];
    const idx = line.findIndex(p => p.tokenNumber === tokenNumber);
    if (idx === -1) return;

    const [patient] = line.splice(idx, 1);
    const insertIdx = Math.min(line.length, idx + 4);
    line.splice(insertIdx, 0, patient);
    this.waitingLine.set(line);
  }

  // Hold Tray Actions
  resumeFromHold(tokenNumber: number): void {
    const tray = [...this.holdTray()];
    const idx = tray.findIndex(p => p.tokenNumber === tokenNumber);
    if (idx === -1) return;

    const [patient] = tray.splice(idx, 1);
    this.holdTray.set(tray);

    // Insert at very top of waiting line so they are next!
    const resumed: WaitingQueuePatient = {
      tokenNumber: patient.tokenNumber,
      name: patient.name,
      age: 45,
      gender: 'M',
      reason: 'Lab Reports Ready Review',
      triageStatus: 'READY',
    };

    this.waitingLine.update(line => [resumed, ...line]);
    this.triggerAnnouncement(
      `Reports Ready: Token #${resumed.tokenNumber} resumed to front of queue.`,
    );
  }

  // Navigation and Feedback
  private triggerAnnouncement(msg: string): void {
    this.lastAnnouncementMessage.set(msg);
    setTimeout(() => {
      this.lastAnnouncementMessage.set(null);
    }, 4000);
  }

  goToRoster(): void {
    this.router.navigate(['/reception/roster']);
  }

  openWalkIn(): void {
    this.router.navigate(['/reception/walkin-booking']);
  }
}
