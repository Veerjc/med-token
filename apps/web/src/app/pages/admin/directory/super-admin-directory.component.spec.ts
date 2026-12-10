import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { AuthService } from '@medical-proj/shared-data-access';
import { SuperAdminDirectoryComponent } from './super-admin-directory.component';

const MOCK_DIRECTORY_RESPONSE = {
  success: true,
  message: 'Master directory retrieved successfully',
  timestamp: new Date().toISOString(),
  data: {
    organizations: [
      {
        id: 'org-1',
        name: 'City Care Health Network',
        model: 'POLYCLINIC' as const,
        slug: 'city-care',
        onboardingPersonId: 'AGENT_PUNE_07',
        adminName: 'Dr. Sunil Varma',
        adminPhone: '+91 98765 00010',
        adminEmail: 'admin@citycare.com',
        clinicsCount: 2,
        doctorsCount: 3,
        status: 'ACTIVE' as const,
      },
      {
        id: 'org-2',
        name: 'Apollo Lifeline Hospital',
        model: 'HOSPITAL' as const,
        slug: 'apollo-lifeline',
        onboardingPersonId: '',
        adminName: 'Dr. Ramesh Rao',
        adminPhone: '+91 98220 33445',
        adminEmail: 'contact@apollo-lifeline.org',
        clinicsCount: 3,
        doctorsCount: 5,
        status: 'ACTIVE' as const,
      },
    ],
    clinics: [
      {
        id: 'cln-1',
        orgId: 'org-1',
        orgName: 'City Care Health Network',
        name: 'Indiranagar Main OPD Branch',
        slug: 'city-care-indiranagar',
        city: 'Bengaluru',
        address: '100ft Road, Indiranagar',
        doctorsCount: 2,
        staffCount: 2,
      },
    ],
    doctors: [
      {
        id: 'doc-1',
        name: 'Dr. Rajesh Mehta',
        specialty: 'Pediatrics',
        room: 'Room 2B',
        clinicName: 'Indiranagar Main OPD Branch',
        phone: '+91 98765 00088',
        email: 'dr.rajesh@citycare.com',
        consultationFee: 650,
        feeType: 'PRESET' as const,
        status: 'OPD_ACTIVE' as const,
      },
    ],
    patients: [
      {
        id: 'pat-1',
        name: 'Rahul Sharma',
        phone: '+91 98234 11223',
        lastToken: 14,
        clinicName: 'Indiranagar Main OPD',
        doctorName: 'Dr. Rajesh Mehta',
        walletBalance: 0,
        status: 'SERVING' as const,
      },
    ],
    staff: [
      {
        id: 'stf-1',
        name: 'Pooja Sharma',
        phone: '+91 98765 43210',
        email: 'pooja@citycare.com',
        clinicName: 'Indiranagar Main OPD',
        desk: 'Front Desk',
        shift: 'Day Shift',
        tokensIssued: 0,
      },
    ],
  },
};

describe('SuperAdminDirectoryComponent', () => {
  let component: SuperAdminDirectoryComponent;
  let fixture: ComponentFixture<SuperAdminDirectoryComponent>;
  let authServiceMock: {
    getMasterDirectory: jest.Mock;
    sendOtp: jest.Mock;
    verifyOtp: jest.Mock;
    sendEmailOtp: jest.Mock;
    verifyEmailOtp: jest.Mock;
    createOnboardingPartner: jest.Mock;
  };

  beforeEach(async () => {
    authServiceMock = {
      getMasterDirectory: jest.fn().mockReturnValue(of(MOCK_DIRECTORY_RESPONSE)),
      sendOtp: jest.fn().mockReturnValue(of({ success: true })),
      verifyOtp: jest.fn().mockReturnValue(of({ success: true })),
      sendEmailOtp: jest.fn().mockReturnValue(of({ success: true })),
      verifyEmailOtp: jest.fn().mockReturnValue(of({ success: true })),
      createOnboardingPartner: jest.fn().mockReturnValue(
        of({
          success: true,
          data: {
            id: 'prt-1',
            userId: 'u-prt-1',
            name: 'Rohan Mehta',
            phone: '+919876543210',
            email: 'rohan@medtoken.in',
            referralCode: 'PTR_ROHANM_AB12',
          },
        }),
      ),
    };

    await TestBed.configureTestingModule({
      imports: [SuperAdminDirectoryComponent],
      providers: [{ provide: AuthService, useValue: authServiceMock }],
    }).compileComponents();

    fixture = TestBed.createComponent(SuperAdminDirectoryComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create the super admin directory component and load live data', () => {
    expect(component).toBeTruthy();
    expect(authServiceMock.getMasterDirectory).toHaveBeenCalled();
  });

  it('should calculate live KPI counters accurately from backend payload', () => {
    expect(component.kpis().organizations).toBe(2);
    expect(component.kpis().clinics).toBe(1);
    expect(component.kpis().doctors).toBe(1);
    expect(component.kpis().patients).toBe(1);
    expect(component.kpis().staff).toBe(1);
  });

  it('should handle backend connection errors gracefully', () => {
    authServiceMock.getMasterDirectory.mockReturnValueOnce(
      throwError(() => ({ error: { message: 'Backend unreachable' } })),
    );
    component.loadDirectory();
    expect(component.isLoading()).toBe(false);
    expect(component.loadError()).toBe('Backend unreachable');
  });

  it('should switch between directory tabs', () => {
    component.setTab('CLINICS');
    expect(component.activeTab()).toBe('CLINICS');

    component.setTab('DOCTORS');
    expect(component.activeTab()).toBe('DOCTORS');

    component.setTab('TREE');
    expect(component.activeTab()).toBe('TREE');
  });

  it('should filter organizations by search query', () => {
    component.searchQuery.set('Apollo');
    expect(component.filteredOrganizations().length).toBe(1);
    expect(component.filteredOrganizations()[0].name).toContain('Apollo');

    component.searchQuery.set('');
    expect(component.filteredOrganizations().length).toBe(2);
  });

  it('should filter doctors by specialty search', () => {
    component.searchQuery.set('Pediatrics');
    expect(component.filteredDoctors().length).toBe(1);
    expect(component.filteredDoctors()[0].name).toBe('Dr. Rajesh Mehta');
  });

  it('should open and close the entity inspector drawer', () => {
    const testOrg = component.organizations()[0];
    component.inspect(testOrg);

    expect(component.isInspectorOpen()).toBe(true);
    expect(component.inspectedEntity()).toBe(testOrg);

    component.closeInspector();
    expect(component.isInspectorOpen()).toBe(false);
    expect(component.inspectedEntity()).toBeNull();
  });

  it('should simulate copy json action', () => {
    component.copyJson();
    expect(component.isCopied()).toBe(true);
  });

  it('should create an onboarding partner after dual OTP verification and display referral code', () => {
    component.openPartnerModal();
    expect(component.canCreatePartner()).toBe(false);

    component.partnerName.set('Rohan Mehta');
    component.partnerPassword.set('Pass1234');
    component.partnerPhone.set('9876543210');
    component.partnerEmail.set('rohan@medtoken.in');

    component.sendPartnerPhoneOtp();
    component.partnerPhoneOtpInput.set('123456');
    component.verifyPartnerPhoneOtp();

    component.sendPartnerEmailOtp();
    component.partnerEmailOtpInput.set('123456');
    component.verifyPartnerEmailOtp();

    expect(component.canCreatePartner()).toBe(true);
    component.createPartner();

    expect(authServiceMock.createOnboardingPartner).toHaveBeenCalledWith({
      name: 'Rohan Mehta',
      email: 'rohan@medtoken.in',
      phone: '+919876543210',
      password: 'Pass1234',
    });
    expect(component.createdPartnerReferralCode()).toBe('PTR_ROHANM_AB12');
  });

  it('should enforce single-row Edit and multi-row Delete selection rules', () => {
    expect(component.canEditSelected()).toBe(false);
    expect(component.canDeleteSelected()).toBe(false);

    component.toggleRowSelection('org-1');
    expect(component.canEditSelected()).toBe(true);
    expect(component.canDeleteSelected()).toBe(true);

    component.openEditModal();
    expect(component.isEntityModalOpen()).toBe(true);
    expect(component.entityModalMode()).toBe('EDIT');
    expect(component.formName()).toBe('City Care Health Network');
    component.closeEntityModal();

    component.toggleRowSelection('org-2');
    expect(component.canEditSelected()).toBe(false);
    expect(component.canDeleteSelected()).toBe(true);

    component.setTab('CLINICS');
    expect(component.selectedIds().length).toBe(0);
  });
});
