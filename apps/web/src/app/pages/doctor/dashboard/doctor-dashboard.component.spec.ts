import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { Router } from '@angular/router';
import { DoctorDashboardComponent } from './doctor-dashboard.component';

describe('DoctorDashboardComponent', () => {
  let fixture: ComponentFixture<DoctorDashboardComponent>;
  let component: DoctorDashboardComponent;
  let router: Router;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HttpClientTestingModule, RouterTestingModule, DoctorDashboardComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(DoctorDashboardComponent);
    component = fixture.componentInstance;
    router = TestBed.inject(Router);
    fixture.detectChanges();
  });

  it('should initialize with clean defaults when no doctor session is linked', () => {
    expect(component.doctorStatus()).toBe('LUNCH_BREAK');
    expect(component.bookedTokens()).toBe(0);
    expect(component.capacityLimit()).toBe(0);
    expect(component.capacityPercentage()).toBe(0);
  });

  it('should expand capacity by 5 after confirmation', () => {
    component.capacityLimit.set(40);
    component.requestExpandCapacity();
    expect(component.pendingConfirmAction()).toBe('EXPAND');
    component.confirmPendingAction();
    expect(component.capacityLimit()).toBe(45);
  });

  it('should toggle queue lock state after confirmation', () => {
    expect(component.isQueueLocked()).toBe(false);
    component.requestToggleQueueLock();
    expect(component.pendingConfirmAction()).toBe('LOCK');
    component.confirmPendingAction();
    expect(component.isQueueLocked()).toBe(true);
  });

  it('should update operational status when setStatus is called', () => {
    component.setStatus('LUNCH_BREAK');
    expect(component.doctorStatus()).toBe('LUNCH_BREAK');
  });

  it('should navigate to /doctor/queue when enterLiveQueue is clicked', () => {
    const navSpy = jest.spyOn(router, 'navigate').mockResolvedValue(true);
    component.enterLiveQueue();
    expect(navSpy).toHaveBeenCalledWith(['/doctor/queue']);
  });
});
