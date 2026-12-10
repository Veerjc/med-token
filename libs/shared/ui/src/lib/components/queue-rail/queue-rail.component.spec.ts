import { ComponentFixture, TestBed } from '@angular/core/testing';
import { QueueRailComponent } from './queue-rail.component';
import { Component, signal } from '@angular/core';

@Component({
  imports: [QueueRailComponent],
  template: `
    <med-queue-rail
      [servingToken]="servingToken()"
      [myToken]="myToken()"
      [tokensAhead]="tokensAhead()"
      [isServing]="isServing()"
    >
    </med-queue-rail>
  `,
})
class TestHostComponent {
  readonly servingToken = signal<number | string>(8);
  readonly myToken = signal<number | string>(14);
  readonly tokensAhead = signal(6);
  readonly isServing = signal(false);
}

describe('QueueRailComponent', () => {
  let fixture: ComponentFixture<TestHostComponent>;
  let host: TestHostComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TestHostComponent, QueueRailComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(TestHostComponent);
    host = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should render padded serving token and my token numbers', () => {
    const bubbles = fixture.nativeElement.querySelectorAll('.queue-rail__bubble-token');
    expect(bubbles[0].textContent.trim()).toBe('#08');
    expect(bubbles[1].textContent.trim()).toBe('#14');
  });

  it('should render avatars capped at 5 with excess badge when 6 ahead', () => {
    const avatars = fixture.nativeElement.querySelectorAll('.queue-rail__avatar');
    const excess = fixture.nativeElement.querySelector('.queue-rail__excess');
    expect(avatars.length).toBe(5);
    expect(excess.textContent.trim()).toBe('+1');
  });

  it('should activate amber alert styling when 3 or fewer ahead', () => {
    host.tokensAhead.set(2);
    fixture.detectChanges();

    const rail = fixture.nativeElement.querySelector('.queue-rail');
    expect(rail.classList.contains('queue-rail--amber')).toBe(true);
  });

  it('should show "You Are Next In Line!" when tokensAhead is 0 and not serving', () => {
    host.tokensAhead.set(0);
    fixture.detectChanges();

    const nextPill = fixture.nativeElement.querySelector('.queue-rail__next-pill');
    expect(nextPill.textContent).toContain('You Are Next In Line!');
  });

  it('should show active consultation pill when isServing is true', () => {
    host.isServing.set(true);
    fixture.detectChanges();

    const servingPill = fixture.nativeElement.querySelector('.queue-rail__serving-pill');
    expect(servingPill.textContent).toContain('Your Consultation is Active');
  });
});
