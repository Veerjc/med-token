import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { signal } from '@angular/core';
import { of } from 'rxjs';
import { SessionCreateComponent } from './session-create.component';
import { AuthService, DiscoveryService } from '@medical-proj/shared-data-access';
import { UserDto, UserRole } from '@medical-proj/shared-models';

describe('SessionCreateComponent', () => {
  let fixture: ComponentFixture<SessionCreateComponent>;
  let component: SessionCreateComponent;

  const mockUser = signal<UserDto | null>({
    id: 'usr-doc-1',
    name: 'Dr. Sarah Jenkins',
    phone: '+919876543210',
    email: 'sarah@clinic.com',
    role: UserRole.DOCTOR,
    clinicId: 'clinic-1',
  });

  const openSessionSpy = jest.fn(() => of({ success: true, message: 'Opened!' }));
  const generateDailySpy = jest.fn(() => of({ success: true, message: 'Generated!' }));

  beforeEach(async () => {
    openSessionSpy.mockClear();
    generateDailySpy.mockClear();

    await TestBed.configureTestingModule({
      imports: [HttpClientTestingModule, RouterTestingModule, SessionCreateComponent],
      providers: [
        {
          provide: AuthService,
          useValue: {
            currentUser: mockUser,
            getMasterDirectory: () =>
              of({
                success: true,
                data: {
                  clinics: [{ id: 'clinic-1', name: 'City Care', city: 'Bengaluru' }],
                  doctors: [
                    {
                      id: 'doc-1',
                      name: 'Dr. Sarah Jenkins',
                      specialty: 'Cardiology',
                      clinicName: 'City Care',
                      phone: '+919876543210',
                      email: 'sarah@clinic.com',
                    },
                  ],
                },
              }),
            getActiveSessions: () => of({ success: true, data: [] }),
            openSession: openSessionSpy,
            generateDailySessions: generateDailySpy,
          },
        },
        {
          provide: DiscoveryService,
          useValue: {
            getDoctorById: () =>
              of({
                success: true,
                data: {
                  id: 'doc-1',
                  dailyTokenCap: 35,
                  schedules: [{ sessionType: 'MORNING', maxCapacity: 25 }],
                },
              }),
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(SessionCreateComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should pre-populate and lock clinic & doctor for DOCTOR role', () => {
    expect(component.selectedClinicId()).toBe('clinic-1');
    expect(component.selectedDoctorId()).toBe('doc-1');
    expect(component.isClinicLocked()).toBe(true);
    expect(component.isDoctorLocked()).toBe(true);
  });

  it('should call openSession on submitSession', () => {
    component.sessionType.set('MORNING');
    component.tokenCapacity.set(30);
    component.submitSession();

    expect(openSessionSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        clinicId: 'clinic-1',
        doctorId: 'doc-1',
        sessionType: 'MORNING',
        tokenCapacity: 30,
      }),
    );
  });

  it('should allow batch generation for RECEPTIONIST / CLINIC_ADMIN / SUPER_ADMIN', () => {
    mockUser.set({
      id: 'usr-rec-1',
      name: 'Front Desk',
      phone: '+919000000001',
      email: 'desk@clinic.com',
      role: UserRole.RECEPTIONIST,
      clinicId: 'clinic-1',
    });
    fixture.detectChanges();

    expect(component.canBatchGenerate()).toBe(true);
    component.batchGenerateDaily();
    expect(generateDailySpy).toHaveBeenCalledWith('clinic-1', component.date());
  });
});
