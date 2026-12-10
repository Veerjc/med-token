import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DoctorStatusSelectComponent } from './doctor-status-select.component';

describe('DoctorStatusSelectComponent', () => {
  let fixture: ComponentFixture<DoctorStatusSelectComponent>;
  let component: DoctorStatusSelectComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DoctorStatusSelectComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(DoctorStatusSelectComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('status', 'OPD_STARTED');
    fixture.detectChanges();
  });

  it('should display the current status and open custom menu on click', () => {
    const trigger = fixture.nativeElement.querySelector('.status-trigger') as HTMLButtonElement;
    expect(trigger.textContent).toContain('OPD Active');
    expect(fixture.nativeElement.querySelector('.status-menu')).toBeNull();

    trigger.click();
    fixture.detectChanges();

    const options = fixture.nativeElement.querySelectorAll('.status-option');
    expect(options.length).toBe(4);
  });

  it('should emit statusChange when selecting a different option', () => {
    const emitSpy = jest.spyOn(component.statusChange, 'emit');
    const trigger = fixture.nativeElement.querySelector('.status-trigger') as HTMLButtonElement;
    trigger.click();
    fixture.detectChanges();

    const breakBtn = fixture.nativeElement.querySelector('#LUNCH_BREAK') as HTMLButtonElement;
    breakBtn.click();
    fixture.detectChanges();

    expect(emitSpy).toHaveBeenCalledWith('LUNCH_BREAK');
    expect(fixture.nativeElement.querySelector('.status-menu')).toBeNull();
  });
});
