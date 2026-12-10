import { ComponentFixture, TestBed } from '@angular/core/testing';
import { WaitTimePillComponent, SessionState } from './wait-time-pill.component';
import { Component, signal } from '@angular/core';

@Component({
  imports: [WaitTimePillComponent],
  template: `
    <med-wait-time-pill
      [waitMins]="waitMins()"
      [sessionStatus]="sessionStatus()"
      [tokensAhead]="tokensAhead()"
      [isServing]="isServing()"
      [compact]="compact()"
    >
    </med-wait-time-pill>
  `,
})
class TestHostComponent {
  readonly waitMins = signal<string | number>('25–35');
  readonly sessionStatus = signal<SessionState>('OPD_STARTED');
  readonly tokensAhead = signal(4);
  readonly isServing = signal(false);
  readonly compact = signal(false);
}

describe('WaitTimePillComponent', () => {
  let fixture: ComponentFixture<TestHostComponent>;
  let host: TestHostComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TestHostComponent, WaitTimePillComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(TestHostComponent);
    host = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should render normal estimated wait time', () => {
    const textEl = fixture.nativeElement.querySelector('.wait-pill__text');
    expect(textEl.textContent).toContain('~25–35 mins');
    expect(textEl.textContent).toContain('(4 ahead)');
  });

  it('should freeze and show amber pause banner when doctor is on LUNCH_BREAK', () => {
    host.sessionStatus.set('LUNCH_BREAK');
    fixture.detectChanges();

    const pill = fixture.nativeElement.querySelector('.wait-pill');
    expect(pill.classList.contains('wait-pill--amber')).toBe(true);
    expect(pill.textContent).toContain('Doctor on Break (~15m)');
  });

  it('should freeze and show blue pause banner when doctor is ON_ROUNDS', () => {
    host.sessionStatus.set('ON_ROUNDS');
    fixture.detectChanges();

    const pill = fixture.nativeElement.querySelector('.wait-pill');
    expect(pill.classList.contains('wait-pill--blue')).toBe(true);
    expect(pill.textContent).toContain('Inpatient Rounds (~20m)');
  });

  it('should freeze and show rose pause banner on EMERGENCY_DUTY', () => {
    host.sessionStatus.set('EMERGENCY_DUTY');
    fixture.detectChanges();

    const pill = fixture.nativeElement.querySelector('.wait-pill');
    expect(pill.classList.contains('wait-pill--rose')).toBe(true);
    expect(pill.textContent).toContain('Emergency Duty (Paused)');
  });

  it('should switch to serving mode when isServing is true', () => {
    host.isServing.set(true);
    fixture.detectChanges();

    const pill = fixture.nativeElement.querySelector('.wait-pill');
    expect(pill.classList.contains('wait-pill--serving')).toBe(true);
    expect(pill.textContent).toContain('In Consultation (Your Turn)');
  });

  it('should apply compact styling when compact is true', () => {
    host.compact.set(true);
    fixture.detectChanges();

    const pill = fixture.nativeElement.querySelector('.wait-pill');
    expect(pill.classList.contains('wait-pill--compact')).toBe(true);
  });
});
