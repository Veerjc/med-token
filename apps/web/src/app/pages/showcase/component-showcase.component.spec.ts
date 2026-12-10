import { TestBed } from '@angular/core/testing';
import { ComponentShowcaseComponent } from './component-showcase.component';

describe('ComponentShowcaseComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ComponentShowcaseComponent],
    }).compileComponents();
  });

  it('should create showcase component and render showcase header', async () => {
    const fixture = TestBed.createComponent(ComponentShowcaseComponent);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('h1')?.textContent).toContain('MedToken Component Showcase');
  });

  it('should switch card state when toggle buttons are clicked', () => {
    const fixture = TestBed.createComponent(ComponentShowcaseComponent);
    const component = fixture.componentInstance;
    component.setCardState('SERVING', 0);
    expect(component.currentStatus()).toBe('SERVING');
    expect(component.currentAhead()).toBe(0);
  });
});
