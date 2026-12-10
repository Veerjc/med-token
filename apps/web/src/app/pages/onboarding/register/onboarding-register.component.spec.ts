import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { OnboardingRegisterComponent } from './onboarding-register.component';

describe('OnboardingRegisterComponent', () => {
  let component: OnboardingRegisterComponent;
  let fixture: ComponentFixture<OnboardingRegisterComponent>;
  let router: Router;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [OnboardingRegisterComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(OnboardingRegisterComponent);
    component = fixture.componentInstance;
    router = TestBed.inject(Router);
    jest.spyOn(router, 'navigate').mockResolvedValue(true);
    fixture.detectChanges();
  });

  it('should create the onboarding register component', () => {
    expect(component).toBeTruthy();
  });

  it('should toggle between guided wizard and direct management modes', () => {
    expect(component.currentMode()).toBe('GUIDED_WIZARD');
    component.setMode('DIRECT_MANAGEMENT');
    expect(component.currentMode()).toBe('DIRECT_MANAGEMENT');
  });

  it('should detect partner attribution and direct onboarding properly', () => {
    component.onboardingPersonId.set('AGENT_MUMBAI_01');
    expect(component.isDirectOnboarding()).toBe(false);
    expect(component.partnerAttributionLabel()).toContain('AGENT_MUMBAI_01');

    component.onboardingPersonId.set('');
    expect(component.isDirectOnboarding()).toBe(true);
    expect(component.partnerAttributionLabel()).toContain('Direct Self-Onboarding');
  });

  it('should step through guided wizard steps', () => {
    expect(component.wizardStep()).toBe(1);
    component.nextStep();
    expect(component.wizardStep()).toBe(2);

    component.nextStep();
    expect(component.wizardStep()).toBe(3);

    component.prevStep();
    expect(component.wizardStep()).toBe(2);
  });

  it('should synchronize dual consultation fee presets with custom input', () => {
    component.selectFeePreset(800);
    expect(component.consultationFee()).toBe(800);

    component.updateCustomFee(650);
    expect(component.consultationFee()).toBe(650);
  });

  it('should simulate dual OTP verification for admin, doctor, and staff', () => {
    component.isAdminPhoneVerified.set(false);
    component.sendMobileOtp('admin');
    expect(component.isAdminPhoneVerified()).toBe(true);

    component.isDoctorEmailVerified.set(false);
    component.sendEmailOtp('doctor');
    expect(component.isDoctorEmailVerified()).toBe(true);
  });

  it('should open direct doctor drawer, add new doctor, and update list', () => {
    component.setMode('DIRECT_MANAGEMENT');
    expect(component.directDoctors().length).toBe(0);
    expect(component.directStaff().length).toBe(0);
    expect(component.directBranches().length).toBe(0);

    component.openAddDoctorDrawer();
    expect(component.isAddDoctorDrawerOpen()).toBe(true);
    expect(component.isNewDocFormValid()).toBe(false);

    component.newDocName.set('Dr. Preeti Patil');
    component.newDocRoom.set('Room 4B');
    component.newDocDept.set('Cardiology');
    component.newDocFee.set(700);
    component.newDocPhone.set('9876543210');
    component.newDocEmail.set('preeti@citycare.com');
    component.verifyDrawerMobileOtp();
    component.verifyDrawerEmailOtp();
    expect(component.isNewDocFormValid()).toBe(true);

    component.saveDoctorDirectly();

    expect(component.isAddDoctorDrawerOpen()).toBe(false);
    expect(component.directDoctors().some(d => d.name === 'Dr. Preeti Patil')).toBe(true);
  });

  it('should add front desk staff and branch directly with validation', () => {
    component.setMode('DIRECT_MANAGEMENT');

    component.openAddStaffDrawer();
    expect(component.isNewStaffFormValid()).toBe(false);
    component.newStaffName.set('Pooja Sharma');
    component.newStaffCounter.set('Counter 1');
    component.newStaffPhone.set('9876543211');
    component.newStaffEmail.set('pooja@citycare.com');
    component.newStaffMobileVerified.set(true);
    component.newStaffEmailVerified.set(true);
    expect(component.isNewStaffFormValid()).toBe(true);
    component.saveStaffDirectly();
    expect(component.directStaff().length).toBe(1);

    component.openAddBranchDrawer();
    expect(component.isNewBranchFormValid()).toBe(false);
    component.newBranchName.set('Indiranagar OPD');
    component.newBranchCity.set('Bengaluru');
    component.newBranchAddress.set('100ft Road, Indiranagar');
    component.newBranchSlug.set('city-care-indiranagar');
    expect(component.isNewBranchFormValid()).toBe(true);
    component.saveBranchDirectly();
    expect(component.directBranches().length).toBe(1);
  });

  it('should navigate to facility portal on activation', () => {
    component.launchFacilityPortal();
    expect(router.navigate).toHaveBeenCalledWith(['/reception/roster']);
  });

  it('should validate admin name, mobile, email and require both OTPs before proceeding', () => {
    expect(component.canProceedCurrentStep()).toBe(false);

    component.adminName.set('Dr. Sunil Varma');
    component.adminPhone.set('9876543210');
    component.adminEmail.set('sunil@clinic.com');
    expect(component.isAdminNameValid()).toBe(true);
    expect(component.isAdminPhoneValid()).toBe(true);
    expect(component.isAdminEmailValid()).toBe(true);
    expect(component.canProceedCurrentStep()).toBe(false);

    component.isAdminPhoneVerified.set(true);
    expect(component.canProceedCurrentStep()).toBe(false);

    component.isAdminEmailVerified.set(true);
    expect(component.canProceedCurrentStep()).toBe(false);

    component.adminPassword.set('Pass1234');
    expect(component.isAdminPasswordValid()).toBe(true);
    expect(component.canProceedCurrentStep()).toBe(true);
  });

  it('should validate admin password required and strength rules', () => {
    component.adminPasswordTouched.set(true);
    expect(component.adminPasswordError()).toContain('required');

    component.adminPassword.set('short');
    expect(component.isAdminPasswordValid()).toBe(false);
    expect(component.adminPasswordError()).toContain('at least 8 characters');

    component.adminPassword.set('onlyletters');
    expect(component.isAdminPasswordValid()).toBe(false);
    expect(component.adminPasswordError()).toContain('letter and 1 number');

    component.adminPassword.set('StrongPass1');
    expect(component.isAdminPasswordValid()).toBe(true);
    expect(component.adminPasswordError()).toBeNull();
  });

  it('should require selecting field partner from typeahead list when non-empty', () => {
    component.onPartnerInput('UNKNOWN_AGENT');
    component.partnerTouched.set(true);
    expect(component.isPartnerValid()).toBe(false);
    expect(component.partnerError()).toContain('Invalid Field Partner ID');

    component.selectPartner({
      id: 'prt-101',
      name: 'Rohan Mehta (Mumbai)',
      referralCode: 'AGENT_MUMBAI_01',
    });
    expect(component.isPartnerValid()).toBe(true);
    expect(component.partnerError()).toBeNull();
  });

  it('should toggle commission info text via info icon', () => {
    expect(component.isCommissionInfoOpen()).toBe(false);
    component.toggleCommissionInfo();
    expect(component.isCommissionInfoOpen()).toBe(true);
  });

  it('should synchronize token capacity presets with custom numeric input', () => {
    component.selectCapacityPreset(100);
    expect(component.capacityTokens()).toBe(100);

    component.updateCustomCapacity(150);
    expect(component.capacityTokens()).toBe(150);
  });

  it('should select an organization from typeahead results', () => {
    component.selectOrganization({
      id: 'org-102',
      name: 'Apollo Spectra OPD',
      slug: 'apollo-spectra',
      displayType: 'HOSPITAL',
    });
    expect(component.orgName()).toBe('Apollo Spectra OPD');
    expect(component.selectedOrgId()).toBe('org-102');
    expect(component.orgSlug()).toBe('apollo-spectra');
    expect(component.orgModel()).toBe('HOSPITAL');
  });
});
