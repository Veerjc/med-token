import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TokenHeroCardComponent } from './token-hero-card.component';
import { Component, signal } from '@angular/core';

@Component({
  imports: [TokenHeroCardComponent],
  template: `
    <med-token-hero-card
      [tokenNumber]="tokenNumber()"
      [status]="status()"
      [tokensAhead]="tokensAhead()"
      [doctorName]="doctorName()"
      [roomNumber]="roomNumber()"
      [clinicName]="clinicName()"
      [estimatedWaitMins]="estimatedWaitMins()"
    >
    </med-token-hero-card>
  `,
})
class TestHostComponent {
  readonly tokenNumber = signal<string | number>(14);
  readonly status = signal<'WAITING' | 'SERVING' | 'HELD' | 'COMPLETED'>('WAITING');
  readonly tokensAhead = signal(5);
  readonly doctorName = signal('Dr. Sarah Chen');
  readonly roomNumber = signal('Room 2B');
  readonly clinicName = signal('Apex Clinic');
  readonly estimatedWaitMins = signal('25-35');
}

describe('TokenHeroCardComponent', () => {
  let fixture: ComponentFixture<TestHostComponent>;
  let host: TestHostComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TestHostComponent, TokenHeroCardComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(TestHostComponent);
    host = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should format token number with leading #', () => {
    const el = fixture.nativeElement.querySelector('.hero-card__number');
    expect(el.textContent.trim()).toBe('#14');
  });

  it('should render clinic name and room badge', () => {
    const clinic = fixture.nativeElement.querySelector('.hero-card__clinic');
    const room = fixture.nativeElement.querySelector('.hero-card__room-badge');
    expect(clinic.textContent.trim()).toBe('Apex Clinic');
    expect(room.textContent.trim()).toContain('Room 2B');
  });

  it('should trigger Amber Alert mode when 3 or fewer tokens ahead in WAITING status', () => {
    host.tokensAhead.set(2);
    fixture.detectChanges();

    const card = fixture.nativeElement.querySelector('.hero-card');
    expect(card.classList.contains('hero-card--amber-alert')).toBe(true);
  });

  it('should apply serving state when status is SERVING', () => {
    host.status.set('SERVING');
    fixture.detectChanges();

    const card = fixture.nativeElement.querySelector('.hero-card');
    expect(card.classList.contains('hero-card--serving')).toBe(true);
  });

  it('should render doctor name and estimated wait time', () => {
    const doctor = fixture.nativeElement.querySelector('.hero-card__doctor-name');
    const wait = fixture.nativeElement.querySelector('.hero-card__wait-value');
    expect(doctor.textContent.trim()).toBe('Dr. Sarah Chen');
    expect(wait.textContent.trim()).toBe('~25-35 mins');
  });
});
