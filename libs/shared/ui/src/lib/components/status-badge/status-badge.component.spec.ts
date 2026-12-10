import { ComponentFixture, TestBed } from '@angular/core/testing';
import { StatusBadgeComponent, StatusBadgeVariant } from './status-badge.component';
import { Component, signal } from '@angular/core';

@Component({
  imports: [StatusBadgeComponent],
  template: `
    <med-status-badge [variant]="variant()" [pulse]="pulse()" [ariaLabel]="ariaLabel()">
      {{ text() }}
    </med-status-badge>
  `,
})
class TestHostComponent {
  readonly variant = signal<StatusBadgeVariant>('emerald');
  readonly pulse = signal(true);
  readonly text = signal('Now Serving');
  readonly ariaLabel = signal('');
}

describe('StatusBadgeComponent', () => {
  let fixture: ComponentFixture<TestHostComponent>;
  let hostComponent: TestHostComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TestHostComponent, StatusBadgeComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(TestHostComponent);
    hostComponent = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should render projected content correctly', () => {
    const badgeEl = fixture.nativeElement.querySelector('.badge__label');
    expect(badgeEl.textContent.trim()).toBe('Now Serving');
  });

  it('should have role="status" for accessibility', () => {
    const badgeEl = fixture.nativeElement.querySelector('.badge');
    expect(badgeEl.getAttribute('role')).toBe('status');
  });

  it('should set aria-label when provided for screen readers', () => {
    hostComponent.ariaLabel.set('Doctor is currently in consultation with patient 12');
    fixture.detectChanges();
    const badgeEl = fixture.nativeElement.querySelector('.badge');
    expect(badgeEl.getAttribute('aria-label')).toBe(
      'Doctor is currently in consultation with patient 12',
    );
  });

  it('should hide pulsing animation from assistive tech via aria-hidden', () => {
    const dotWrapper = fixture.nativeElement.querySelector('.badge__dot-wrapper');
    expect(dotWrapper.getAttribute('aria-hidden')).toBe('true');
  });

  it('should apply emerald variant class by default', () => {
    const badgeEl = fixture.nativeElement.querySelector('.badge');
    expect(badgeEl.classList.contains('badge--emerald')).toBe(true);
  });

  it('should switch variant class when input changes', () => {
    hostComponent.variant.set('amber');
    fixture.detectChanges();
    const badgeEl = fixture.nativeElement.querySelector('.badge');
    expect(badgeEl.classList.contains('badge--amber')).toBe(true);
  });

  it('should hide pulsing dot when pulse is false', () => {
    hostComponent.pulse.set(false);
    fixture.detectChanges();
    const dot = fixture.nativeElement.querySelector('.badge__dot-wrapper');
    expect(dot).toBeNull();
  });
});
