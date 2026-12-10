import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { of } from 'rxjs';
import { DoctorQueueComponent } from './doctor-queue.component';
import { AuthService, TokensService } from '@medical-proj/shared-data-access';

describe('DoctorQueueComponent', () => {
  let fixture: ComponentFixture<DoctorQueueComponent>;
  let component: DoctorQueueComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HttpClientTestingModule, RouterTestingModule, DoctorQueueComponent],
      providers: [
        {
          provide: AuthService,
          useValue: {
            currentUser: () => ({
              id: 'usr-doc-1',
              name: 'Dr. Sarah Jenkins',
              clinicId: 'clinic-1',
            }),
            getActiveSessions: () =>
              of({
                success: true,
                data: [
                  {
                    id: 'sess-101',
                    sessionType: 'MORNING',
                    status: 'OPD_STARTED',
                    date: '2026-12-07',
                    startTime: '09:00',
                    endTime: '13:00',
                    doctor: {
                      userId: 'usr-doc-1',
                      roomNumber: 'ROOM 1A',
                      user: { name: 'Dr. Sarah Jenkins' },
                    },
                  },
                ],
              }),
          },
        },
        {
          provide: TokensService,
          useValue: {
            getSessionTokens: () =>
              of({
                success: true,
                data: [
                  {
                    id: 'tok-14',
                    tokenNumber: 14,
                    patientName: 'Rahul Sharma',
                    patientAge: 24,
                    patientGender: 'M',
                    patientPhone: '+91 98765 43210',
                    status: 'IN_PROGRESS',
                  },
                  {
                    id: 'tok-15',
                    tokenNumber: 15,
                    patientName: 'Priya Patel',
                    patientAge: 31,
                    patientGender: 'F',
                    status: 'WAITING',
                  },
                ],
              }),
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(DoctorQueueComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should hydrate session header and tokens from backend APIs', () => {
    expect(component.sessionId()).toBe('sess-101');
    expect(component.sessionTitle()).toBe('MORNING OPD Session');
    expect(component.sessionTime()).toBe('2026-12-07 • 09:00 – 13:00');
    expect(component.currentPatient().tokenNumber).toBe(14);
    expect(component.waitingLine().length).toBe(1);
  });

  it('should advance to next patient #15 when doneAndNext is clicked', () => {
    component.doneAndNext();
    expect(component.currentPatient().tokenNumber).toBe(15);
    expect(component.completedCount()).toBe(1);
    expect(component.waitingLine().length).toBe(0);
  });

  it('should push absent patient into heldList when absentPush5 is clicked', () => {
    component.absentPush5();
    expect(component.currentPatient().tokenNumber).toBe(15);
    expect(component.heldList().some(p => p.tokenNumber === 14)).toBe(true);
  });

  it('should hide absent button when consultation exceeds 10 minutes (Auto-Lock Rule)', () => {
    component.minutesElapsed.set(11);
    fixture.detectChanges();

    expect(component.isAbsentLocked()).toBe(true);
    const absentBtn = fixture.nativeElement.querySelector('.action-btn--absent');
    expect(absentBtn).toBeNull();
  });

  it('should toggle vitals accordion visibility (collapsed by default)', () => {
    expect(component.showVitals()).toBe(false);
    component.toggleVitals();
    expect(component.showVitals()).toBe(true);
  });
});
