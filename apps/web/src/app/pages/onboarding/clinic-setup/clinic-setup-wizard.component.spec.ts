import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { ClinicSetupWizardComponent } from './clinic-setup-wizard.component';

describe('ClinicSetupWizardComponent', () => {
  let component: ClinicSetupWizardComponent;
  let fixture: ComponentFixture<ClinicSetupWizardComponent>;
  let router: Router;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ClinicSetupWizardComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(ClinicSetupWizardComponent);
    component = fixture.componentInstance;
    router = TestBed.inject(Router);
    jest.spyOn(router, 'navigate').mockResolvedValue(true);
    fixture.detectChanges();
  });

  it('should create the clinic setup wizard component', () => {
    expect(component).toBeTruthy();
  });

  it('should advance and reverse through 4 setup steps', () => {
    expect(component.activeStep()).toBe(1);
    component.nextStep();
    expect(component.activeStep()).toBe(2);

    component.nextStep();
    expect(component.activeStep()).toBe(3);

    component.prevStep();
    expect(component.activeStep()).toBe(2);

    component.setStep(4);
    expect(component.activeStep()).toBe(4);
  });

  it('should calculate consultation fee with transparent platform fee', () => {
    component.selectFee(800);
    expect(component.consultationFee()).toBe(800);
    expect(component.totalPatientFee()).toBe(815);

    component.updateCustomFee(450);
    expect(component.consultationFee()).toBe(450);
    expect(component.totalPatientFee()).toBe(465);
  });

  it('should select medical specialty chip', () => {
    component.selectSpecialty('👶 Pediatrics');
    expect(component.selectedSpecialty()).toBe('👶 Pediatrics');
  });

  it('should toggle active clinic days of week', () => {
    expect(component.activeDays()).toContain('Mon');
    component.toggleDay('Mon');
    expect(component.activeDays()).not.toContain('Mon');

    component.toggleDay('Sun');
    expect(component.activeDays()).toContain('Sun');
  });

  it('should adjust token capacity per shift', () => {
    component.adjustCapacity(5);
    expect(component.shiftCapacity()).toBe(40);

    component.adjustCapacity(-10);
    expect(component.shiftCapacity()).toBe(30);
  });

  it('should switch physical standee formats', () => {
    component.setStandeeFormat('A4');
    expect(component.standeeFormat()).toBe('A4');

    component.setStandeeFormat('A5');
    expect(component.standeeFormat()).toBe('A5');
  });

  it('should order physical standee kit', done => {
    expect(component.isOrderPlaced()).toBe(false);
    component.orderPhysicalStandee();
    expect(component.isOrderPlaced()).toBe(true);
    done();
  });

  it('should navigate to reception roster on launch', () => {
    component.launchLiveFacility();
    expect(router.navigate).toHaveBeenCalledWith(['/reception/roster']);
  });
});
