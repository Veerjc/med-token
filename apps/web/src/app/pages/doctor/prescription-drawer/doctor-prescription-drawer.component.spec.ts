import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { DoctorPrescriptionDrawerComponent } from './doctor-prescription-drawer.component';

describe('DoctorPrescriptionDrawerComponent', () => {
  let component: DoctorPrescriptionDrawerComponent;
  let fixture: ComponentFixture<DoctorPrescriptionDrawerComponent>;
  let router: Router;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DoctorPrescriptionDrawerComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(DoctorPrescriptionDrawerComponent);
    component = fixture.componentInstance;
    router = TestBed.inject(Router);
    jest.spyOn(router, 'navigate').mockResolvedValue(true);
    fixture.detectChanges();
  });

  it('should create the prescription drawer component', () => {
    expect(component).toBeTruthy();
  });

  it('should initialize with empty active patient context and allow updating it', () => {
    expect(component.patient().tokenNumber).toBe(0);
    component.patient.set({
      tokenNumber: 14,
      name: 'Rajesh Kumar',
      age: 48,
      gender: 'M',
      bp: '130/85',
      sugar: '110 mg/dL',
      weight: '74 kg',
      allergies: 'NKDA',
    });
    expect(component.patient().tokenNumber).toBe(14);
    expect(component.patient().name).toBe('Rajesh Kumar');
  });

  it('should toggle clinical diagnoses chips', () => {
    const item = '🩺 Type 2 Diabetes';
    component.toggleDiagnosis(item);
    expect(component.selectedDiagnoses()).toContain(item);

    component.toggleDiagnosis(item);
    expect(component.selectedDiagnoses()).not.toContain(item);
  });

  it('should add custom diagnosis', () => {
    component.customDiagnosis.set('Migraine');
    component.addCustomDiagnosis();
    expect(component.selectedDiagnoses()).toContain('Migraine');
    expect(component.customDiagnosis()).toBe('');
  });

  it('should add medication from quick-add palette and update duration', () => {
    const initialCount = component.prescriptions().length;
    component.addMedication({
      name: 'Tab. Paracetamol',
      dosage: '650mg',
      defaultTiming: '1-0-1',
      defaultFood: 'After Food',
      defaultDuration: 5,
    });
    expect(component.prescriptions().length).toBe(initialCount + 1);

    component.updateDuration(0, 14);
    expect(component.prescriptions()[0].durationDays).toBe(14);
  });

  it('should remove a prescribed medication', () => {
    component.addMedication({
      name: 'Tab. Paracetamol',
      dosage: '650mg',
      defaultTiming: '1-0-1',
      defaultFood: 'After Food',
      defaultDuration: 5,
    });
    const initialCount = component.prescriptions().length;
    component.removeMedication(0);
    expect(component.prescriptions().length).toBe(initialCount - 1);
  });

  it('should calculate follow-up date properly', () => {
    component.selectFollowUp(7);
    expect(component.followUpDateCalculated()).toMatch(/^\d{4}-\d{2}-\d{2}$/);

    component.selectFollowUp(0);
    expect(component.followUpDateCalculated()).toBe('SOS (As Needed)');
  });

  it('should navigate back to queue on close or discard', () => {
    component.closeDrawer();
    expect(router.navigate).toHaveBeenCalledWith(['/doctor/queue']);
  });

  it('should save consultation notes and redirect', done => {
    component.saveAndComplete();
    expect(component.isSaving()).toBe(true);

    setTimeout(() => {
      expect(router.navigate).toHaveBeenCalledWith(['/doctor/queue']);
      done();
    }, 350);
  });
});
