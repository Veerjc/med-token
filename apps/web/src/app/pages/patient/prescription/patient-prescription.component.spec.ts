import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { PatientPrescriptionComponent } from './patient-prescription.component';

describe('PatientPrescriptionComponent', () => {
  let fixture: ComponentFixture<PatientPrescriptionComponent>;
  let component: PatientPrescriptionComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RouterTestingModule, PatientPrescriptionComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(PatientPrescriptionComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should render prescribed medicines and dosage slots when populated', () => {
    component.doctorName.set('Dr. Sarah Jenkins');
    component.clinicName.set('Apex Health Clinic');
    component.medicines.set([
      {
        id: 'med_01',
        name: 'Amlodipine',
        dosage: '5mg',
        form: 'Tab',
        morning: 1,
        afternoon: 0,
        night: 0,
        foodTiming: 'After Food',
        durationDays: 30,
        quantity: 30,
      },
    ]);
    fixture.detectChanges();

    expect(component.doctorName()).toContain('Dr. Sarah Jenkins');
    expect(component.clinicName()).toContain('Apex Health Clinic');
    const medCards = fixture.nativeElement.querySelectorAll('.med-item');
    expect(medCards.length).toBe(1);
    expect(medCards[0].textContent).toContain('Amlodipine 5mg');

    const slots = medCards[0].querySelectorAll('.dosage-slot');
    expect(slots[0].classList.contains('dosage-slot--active')).toBe(true);
    expect(slots[1].classList.contains('dosage-slot--active')).toBe(false);
  });

  it('should trigger window.print when downloadPdf is called', () => {
    const printSpy = jest.spyOn(window, 'print').mockImplementation();
    component.downloadPdf();
    expect(printSpy).toHaveBeenCalled();
  });
});
