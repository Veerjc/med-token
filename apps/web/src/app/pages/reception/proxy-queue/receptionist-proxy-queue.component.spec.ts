import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { ReceptionistProxyQueueComponent } from './receptionist-proxy-queue.component';

describe('ReceptionistProxyQueueComponent', () => {
  let component: ReceptionistProxyQueueComponent;
  let fixture: ComponentFixture<ReceptionistProxyQueueComponent>;
  let router: Router;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ReceptionistProxyQueueComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(ReceptionistProxyQueueComponent);
    component = fixture.componentInstance;
    router = TestBed.inject(Router);
    jest.spyOn(router, 'navigate').mockResolvedValue(true);
    fixture.detectChanges();
  });

  it('should create the proxy queue component', () => {
    expect(component).toBeTruthy();
  });

  it('should display active patient in consultation room', () => {
    expect(component.currentPatient()?.tokenNumber).toBe(14);
    expect(component.currentPatient()?.name).toBe('Rajesh Kumar');
  });

  it('should complete current consultation and promote next waiting patient on Done & Call Next', () => {
    const nextToken = component.nextUpToken();
    expect(nextToken).toBe(15);

    component.doneAndCallNext();

    expect(component.currentPatient()?.tokenNumber).toBe(15);
    expect(component.currentPatient()?.name).toBe('Sunita More');
    expect(component.completedCount()).toBe(14);
    expect(component.waitingLine().length).toBe(5);
  });

  it('should trigger chime recall message', () => {
    component.chimeRecall();
    expect(component.lastAnnouncementMessage()).toContain('RECALL: Token #14');
  });

  it('should send active patient to lab hold tray', () => {
    const originalToken = component.currentPatient()?.tokenNumber;
    component.sendToLab();

    expect(component.holdTray().some(p => p.tokenNumber === originalToken)).toBe(true);
    // And advances to next patient
    expect(component.currentPatient()?.tokenNumber).toBe(15);
  });

  it('should push active patient 5 spots down on absent', () => {
    const originalToken = component.currentPatient()?.tokenNumber;
    component.absentPush5Active();

    expect(component.waitingLine().some(p => p.tokenNumber === originalToken)).toBe(true);
    expect(component.currentPatient()?.tokenNumber).toBe(15);
  });

  it('should bump patient to front of line on priority bump', () => {
    const targetToken = 17;
    component.priorityBump(targetToken);

    expect(component.waitingLine()[0].tokenNumber).toBe(17);
    expect(component.waitingLine()[0].triageStatus).toBe('URGENT');
  });

  it('should resume patient from hold tray to front of waiting line', () => {
    component.resumeFromHold(9);

    expect(component.holdTray().some(p => p.tokenNumber === 9)).toBe(false);
    expect(component.waitingLine()[0].tokenNumber).toBe(9);
  });

  it('should navigate to roster board', () => {
    component.goToRoster();
    expect(router.navigate).toHaveBeenCalledWith(['/reception/roster']);
  });
});
