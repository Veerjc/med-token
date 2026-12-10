import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { DoctorScheduleComponent } from './doctor-schedule.component';

describe('DoctorScheduleComponent', () => {
  let component: DoctorScheduleComponent;
  let fixture: ComponentFixture<DoctorScheduleComponent>;
  let router: Router;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DoctorScheduleComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(DoctorScheduleComponent);
    component = fixture.componentInstance;
    router = TestBed.inject(Router);
    jest.spyOn(router, 'navigate').mockResolvedValue(true);
    fixture.detectChanges();
  });

  it('should create the schedule component', () => {
    expect(component).toBeTruthy();
  });

  it('should toggle days of week in the planner', () => {
    expect(component.selectedDays()).toContain('Mon');
    component.toggleDay('Mon');
    expect(component.selectedDays()).not.toContain('Mon');

    component.toggleDay('Sat');
    expect(component.selectedDays()).toContain('Sat');
  });

  it('should calculate consultation velocity accurately for morning and evening shifts', () => {
    // 4 hours = 240 mins. 240 / 40 = 6.0 mins
    expect(component.morningSlotMins()).toBe(6);

    // Evening: 240 / 35 = 6.857 -> 6.9 mins
    expect(component.eveningSlotMins()).toBe(6.9);
  });

  it('should adjust shift capacity using stepper controls', () => {
    component.adjustCapacity('morning', 5);
    expect(component.morningShift().capacity).toBe(45);

    component.adjustCapacity('morning', -10);
    expect(component.morningShift().capacity).toBe(35);
  });

  it('should toggle morning and evening shifts on/off', () => {
    component.toggleMorningShift();
    expect(component.morningShift().enabled).toBe(false);

    component.toggleEveningShift();
    expect(component.eveningShift().enabled).toBe(false);
  });

  it('should add and remove planned holidays', () => {
    component.newHolidayTitle.set('Diwali Festival Vacation');
    component.newHolidayStart.set('2026-11-01');
    component.newHolidayEnd.set('2026-11-05');
    component.addHoliday();

    expect(component.holidays().length).toBe(2);
    expect(component.holidays()[1].title).toBe('Diwali Festival Vacation');

    component.removeHoliday(component.holidays()[1].id);
    expect(component.holidays().length).toBe(1);
  });

  it('should send emergency WhatsApp broadcast', () => {
    expect(component.emergency().isBroadcastSent).toBe(false);
    component.sendEmergencyBroadcast();
    expect(component.emergency().isBroadcastSent).toBe(true);
  });

  it('should navigate back to dashboard', () => {
    component.backToDashboard();
    expect(router.navigate).toHaveBeenCalledWith(['/doctor/dashboard']);
  });

  it('should display success feedback on schedule save', () => {
    component.saveSchedule();
    expect(component.saveSuccessMessage()).toContain('synced successfully');
  });
});
