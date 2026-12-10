import { Route } from '@angular/router';
import { PatientBookingComponent } from './pages/patient/booking/patient-booking.component';
import { PatientSearchComponent } from './pages/patient/search/patient-search.component';
import { PatientTrackingComponent } from './pages/patient/tracking/patient-tracking.component';
import { PatientPrescriptionComponent } from './pages/patient/prescription/patient-prescription.component';
import { PatientWalletComponent } from './pages/patient/wallet/patient-wallet.component';
import { PatientBookingsComponent } from './pages/patient/bookings/patient-bookings.component';
import { DoctorDashboardComponent } from './pages/doctor/dashboard/doctor-dashboard.component';
import { DoctorQueueComponent } from './pages/doctor/queue/doctor-queue.component';
import { DoctorPrescriptionDrawerComponent } from './pages/doctor/prescription-drawer/doctor-prescription-drawer.component';
import { DoctorScheduleComponent } from './pages/doctor/schedule/doctor-schedule.component';
import { ReceptionistRosterComponent } from './pages/reception/roster/receptionist-roster.component';
import { ReceptionistWalkinBookingComponent } from './pages/reception/walkin-booking/receptionist-walkin-booking.component';
import { ReceptionistProxyQueueComponent } from './pages/reception/proxy-queue/receptionist-proxy-queue.component';
import { OnboardingRegisterComponent } from './pages/onboarding/register/onboarding-register.component';
import { ClinicSetupWizardComponent } from './pages/onboarding/clinic-setup/clinic-setup-wizard.component';
import { ComponentShowcaseComponent } from './pages/showcase/component-showcase.component';
import { LoginComponent } from './pages/auth/login/login.component';
import { ChangePasswordComponent } from './pages/auth/change-password/change-password.component';
import { PartnerDashboardComponent } from './pages/partner/partner-dashboard.component';
import { ClinicAdminDashboardComponent } from './pages/clinic-admin/clinic-admin-dashboard.component';
import { SessionCreateComponent } from './pages/sessions/session-create.component';
import {
  authGuard,
  guestOnlyGuard,
  roleGuard,
  unsavedChangesGuard,
} from './core/guards/role.guard';

export const appRoutes: Route[] = [
  // Auth
  { path: 'login', component: LoginComponent, canActivate: [guestOnlyGuard] },
  { path: 'change-password', component: ChangePasswordComponent, canActivate: [authGuard] },

  // Clinic Admin Portal
  {
    path: 'clinic-admin/dashboard',
    component: ClinicAdminDashboardComponent,
    canActivate: [roleGuard],
    data: { roles: ['CLINIC_ADMIN'] },
  },

  // Default & Patient Portal
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  { path: 'search', component: PatientSearchComponent },
  { path: 'book/:slug', component: PatientBookingComponent },
  { path: 'track/:trackingCode', component: PatientTrackingComponent },
  { path: 'rx/:tokenCode', component: PatientPrescriptionComponent },
  {
    path: 'bookings',
    component: PatientBookingsComponent,
    canActivate: [roleGuard],
    data: { roles: ['PATIENT'] },
  },
  {
    path: 'wallet',
    component: PatientWalletComponent,
    canActivate: [roleGuard],
    data: { roles: ['PATIENT'] },
  },

  // Onboarding Partner Portal
  {
    path: 'partner',
    component: PartnerDashboardComponent,
    canActivate: [roleGuard],
    data: { roles: ['ONBOARDING_PARTNER'] },
  },

  // Doctor Portal
  {
    path: 'doctor/dashboard',
    component: DoctorDashboardComponent,
    canActivate: [roleGuard],
    data: { roles: ['DOCTOR'] },
  },
  {
    path: 'doctor/queue',
    component: DoctorQueueComponent,
    canActivate: [roleGuard],
    data: { roles: ['DOCTOR'] },
  },
  {
    path: 'doctor/notes',
    component: DoctorPrescriptionDrawerComponent,
    canActivate: [roleGuard],
    data: { roles: ['DOCTOR'] },
  },
  {
    path: 'doctor/schedule',
    component: DoctorScheduleComponent,
    canActivate: [roleGuard],
    canDeactivate: [unsavedChangesGuard],
    data: { roles: ['DOCTOR'] },
  },

  // Reception Portal
  {
    path: 'reception/roster',
    component: ReceptionistRosterComponent,
    canActivate: [roleGuard],
    data: { roles: ['RECEPTIONIST', 'CLINIC_ADMIN'] },
  },
  {
    path: 'reception/walkin-booking',
    component: ReceptionistWalkinBookingComponent,
    canActivate: [roleGuard],
    data: { roles: ['RECEPTIONIST', 'CLINIC_ADMIN'] },
  },
  {
    path: 'reception/proxy-queue',
    component: ReceptionistProxyQueueComponent,
    canActivate: [roleGuard],
    data: { roles: ['RECEPTIONIST', 'CLINIC_ADMIN'] },
  },
  {
    path: 'reception/cash-ledger',
    loadComponent: () =>
      import('./pages/reception/cash-ledger/receptionist-cash-ledger.component').then(
        m => m.ReceptionistCashLedgerComponent,
      ),
    canActivate: [roleGuard],
    data: { roles: ['RECEPTIONIST', 'CLINIC_ADMIN'] },
  },

  // Shared OPD Session Management
  {
    path: 'sessions/new',
    component: SessionCreateComponent,
    canActivate: [roleGuard],
    data: { roles: ['DOCTOR', 'RECEPTIONIST', 'CLINIC_ADMIN', 'SUPER_ADMIN'] },
  },

  // Onboarding Portal
  {
    path: 'onboarding/register',
    component: OnboardingRegisterComponent,
    canActivate: [roleGuard],
    data: { roles: ['CLINIC_ADMIN', 'ONBOARDING_PARTNER', 'SUPER_ADMIN'] },
  },
  {
    path: 'onboarding/clinic-setup',
    component: ClinicSetupWizardComponent,
    canActivate: [roleGuard],
    data: { roles: ['CLINIC_ADMIN', 'ONBOARDING_PARTNER', 'SUPER_ADMIN'] },
  },

  // Super Admin Portal
  {
    path: 'admin/directory',
    loadComponent: () =>
      import('./pages/admin/directory/super-admin-directory.component').then(
        m => m.SuperAdminDirectoryComponent,
      ),
    canActivate: [roleGuard],
    data: { roles: ['SUPER_ADMIN'] },
  },

  // Component Showcase (Design System Showcase)
  { path: 'showcase', component: ComponentShowcaseComponent },

  // Wildcard Fallback
  { path: '**', redirectTo: 'login' },
];
