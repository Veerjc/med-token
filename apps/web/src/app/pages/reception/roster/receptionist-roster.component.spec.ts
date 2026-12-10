import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { Router } from '@angular/router';
import { DoctorRoomState, ReceptionistRosterComponent } from './receptionist-roster.component';

const MOCK_ROOMS: DoctorRoomState[] = [
  {
    id: 'room-1a',
    roomNumber: 'ROOM 1A',
    department: 'CARDIOLOGY',
    doctorName: 'Dr. Sarah Jenkins',
    qualification: 'MD',
    status: 'ACTIVE',
    statusLabel: 'OPD Active',
    bookedCount: 10,
    capacityLimit: 30,
    currentPatient: {
      tokenNumber: 14,
      name: 'Rahul',
      age: 24,
      gender: 'M',
      phone: '9876543210',
      reason: 'Check',
    },
    upcomingLine: [
      { tokenNumber: 15, name: 'Priya', age: 30, gender: 'F', phone: '9876543211', reason: 'BP' },
      { tokenNumber: 16, name: 'Amit', age: 40, gender: 'M', phone: '9876543212', reason: 'ECG' },
    ],
  },
  {
    id: 'room-3a',
    roomNumber: 'ROOM 3A',
    department: 'GENERAL',
    doctorName: 'Dr. Ananya Iyer',
    qualification: 'MBBS',
    status: 'BREAK',
    statusLabel: 'On Break',
    bookedCount: 5,
    capacityLimit: 20,
    currentPatient: null,
    upcomingLine: [
      {
        tokenNumber: 10,
        name: 'Deshmukh',
        age: 45,
        gender: 'M',
        phone: '9876543213',
        reason: 'Followup',
      },
    ],
  },
];

describe('ReceptionistRosterComponent', () => {
  let component: ReceptionistRosterComponent;
  let fixture: ComponentFixture<ReceptionistRosterComponent>;
  let router: Router;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HttpClientTestingModule, ReceptionistRosterComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(ReceptionistRosterComponent);
    component = fixture.componentInstance;
    component.rooms.set(MOCK_ROOMS);
    router = TestBed.inject(Router);
    jest.spyOn(router, 'navigate').mockResolvedValue(true);
    fixture.detectChanges();
  });

  it('should create the receptionist roster component', () => {
    expect(component).toBeTruthy();
  });

  it('should display clinic name and room list', () => {
    expect(component.clinicName).toBe('Reception Desk');
    expect(component.rooms().length).toBe(2);
  });

  it('should calculate active rooms and total waiting count correctly', () => {
    expect(component.activeRoomsCount()).toBe(1);
    expect(component.totalWaitingCount()).toBe(3);
  });

  it('should filter rooms by operational status filter', () => {
    component.setStatusFilter('ACTIVE');
    expect(component.filteredRooms().length).toBe(1);

    component.setStatusFilter('BREAK');
    expect(component.filteredRooms().length).toBe(1);
    expect(component.filteredRooms()[0].roomNumber).toBe('ROOM 3A');

    component.setStatusFilter('ALL');
    expect(component.filteredRooms().length).toBe(2);
  });

  it('should search rooms by patient name and doctor name', () => {
    component.searchQuery.set('Deshmukh');
    expect(component.filteredRooms().length).toBe(1);
    expect(component.filteredRooms()[0].roomNumber).toBe('ROOM 3A');

    component.searchQuery.set('Jenkins');
    expect(component.filteredRooms().length).toBe(1);
    expect(component.filteredRooms()[0].doctorName).toBe('Dr. Sarah Jenkins');
  });

  it('should toggle filter expander drawer', () => {
    expect(component.isFilterExpanderOpen()).toBe(false);
    component.toggleFilterExpander();
    expect(component.isFilterExpanderOpen()).toBe(true);
  });

  it('should proxy call next patient and update room state', () => {
    const targetRoom = 'room-1a';
    component.proxyCallNext(targetRoom);

    const updatedRoom = component.rooms().find(r => r.id === targetRoom);
    expect(updatedRoom?.currentPatient?.tokenNumber).toBe(15);
    expect(updatedRoom?.upcomingLine.length).toBe(1);
  });

  it('should proxy absent push 5 spots back in queue line', () => {
    const targetRoom = 'room-1a';
    const originalCurrent = component.rooms().find(r => r.id === targetRoom)?.currentPatient;

    component.proxyAbsentPush5(targetRoom);

    const updatedRoom = component.rooms().find(r => r.id === targetRoom);
    expect(updatedRoom?.currentPatient?.tokenNumber).toBe(15);
    expect(
      updatedRoom?.upcomingLine.some(p => p.tokenNumber === originalCurrent?.tokenNumber),
    ).toBe(true);
  });

  it('should navigate to cash ledger', () => {
    component.openCashLedger();
    expect(router.navigate).toHaveBeenCalledWith(['/reception/cash-ledger']);
  });
});
