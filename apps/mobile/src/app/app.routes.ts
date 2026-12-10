import { Route } from '@angular/router';
import { authGuard, guestOnlyGuard, roleGuard } from './core/guards/role.guard';

export const appRoutes: Route[] = [
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  {
    path: 'login',
    canActivate: [guestOnlyGuard],
    loadComponent: () => import('./pages/auth/login/login.page').then(m => m.MobileLoginPage),
  },
  {
    path: 'change-password',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./pages/auth/change-password/change-password.page').then(
        m => m.MobileChangePasswordPage,
      ),
  },
  // Patient Portal
  {
    path: 'search',
    loadComponent: () =>
      import('./pages/patient/search/search.page').then(m => m.MobilePatientSearchPage),
  },
  {
    path: 'book/:slug',
    loadComponent: () =>
      import('./pages/patient/booking/booking.page').then(m => m.MobilePatientBookingPage),
  },
  {
    path: 'bookings',
    canActivate: [roleGuard],
    data: { roles: ['PATIENT'] },
    loadComponent: () =>
      import('./pages/patient/bookings/bookings.page').then(m => m.MobilePatientBookingsPage),
  },
  {
    path: 'track/:trackingCode',
    loadComponent: () =>
      import('./pages/patient/tracking/tracking.page').then(m => m.MobilePatientTrackingPage),
  },
  {
    path: 'rx/:tokenCode',
    loadComponent: () =>
      import('./pages/patient/prescription/prescription.page').then(
        m => m.MobilePatientPrescriptionPage,
      ),
  },
  {
    path: 'wallet',
    canActivate: [roleGuard],
    data: { roles: ['PATIENT'] },
    loadComponent: () =>
      import('./pages/patient/wallet/wallet.page').then(m => m.MobilePatientWalletPage),
  },
  // Doctor Portal
  {
    path: 'doctor/dashboard',
    canActivate: [roleGuard],
    data: { roles: ['DOCTOR'] },
    loadComponent: () =>
      import('./pages/doctor/dashboard/dashboard.page').then(m => m.MobileDoctorDashboardPage),
  },
  {
    path: 'doctor/queue',
    canActivate: [roleGuard],
    data: { roles: ['DOCTOR'] },
    loadComponent: () =>
      import('./pages/doctor/queue/queue.page').then(m => m.MobileDoctorQueuePage),
  },
  {
    path: 'doctor/schedule',
    canActivate: [roleGuard],
    data: { roles: ['DOCTOR'] },
    loadComponent: () =>
      import('./pages/doctor/schedule/schedule.page').then(m => m.MobileDoctorSchedulePage),
  },
  // Receptionist Portal
  {
    path: 'reception/roster',
    canActivate: [roleGuard],
    data: { roles: ['RECEPTIONIST', 'CLINIC_ADMIN'] },
    loadComponent: () =>
      import('./pages/reception/roster/roster.page').then(m => m.MobileReceptionRosterPage),
  },
  {
    path: 'reception/walkin-booking',
    canActivate: [roleGuard],
    data: { roles: ['RECEPTIONIST', 'CLINIC_ADMIN'] },
    loadComponent: () =>
      import('./pages/reception/walkin-booking/walkin-booking.page').then(
        m => m.MobileReceptionWalkinBookingPage,
      ),
  },
  {
    path: 'reception/proxy-queue',
    canActivate: [roleGuard],
    data: { roles: ['RECEPTIONIST', 'CLINIC_ADMIN'] },
    loadComponent: () =>
      import('./pages/reception/proxy-queue/proxy-queue.page').then(
        m => m.MobileReceptionProxyQueuePage,
      ),
  },
  {
    path: 'reception/cash-ledger',
    canActivate: [roleGuard],
    data: { roles: ['RECEPTIONIST', 'CLINIC_ADMIN'] },
    loadComponent: () =>
      import('./pages/reception/cash-ledger/cash-ledger.page').then(
        m => m.MobileReceptionCashLedgerPage,
      ),
  },
  // OPD Session Create
  {
    path: 'sessions/new',
    canActivate: [roleGuard],
    data: { roles: ['SUPER_ADMIN', 'CLINIC_ADMIN', 'DOCTOR', 'RECEPTIONIST'] },
    loadComponent: () =>
      import('./pages/sessions/session-create.page').then(m => m.MobileSessionCreatePage),
  },
  // Clinic Admin & Partner
  {
    path: 'clinic-admin/dashboard',
    canActivate: [roleGuard],
    data: { roles: ['CLINIC_ADMIN'] },
    loadComponent: () =>
      import('./pages/clinic-admin/clinic-admin-dashboard.page').then(
        m => m.MobileClinicAdminDashboardPage,
      ),
  },
  {
    path: 'partner',
    canActivate: [roleGuard],
    data: { roles: ['ONBOARDING_PARTNER'] },
    loadComponent: () =>
      import('./pages/partner/partner-dashboard.page').then(m => m.MobilePartnerDashboardPage),
  },
  // Onboarding
  {
    path: 'onboarding/register',
    canActivate: [roleGuard],
    data: { roles: ['SUPER_ADMIN', 'ONBOARDING_PARTNER', 'CLINIC_ADMIN'] },
    loadComponent: () =>
      import('./pages/onboarding/register/register.page').then(m => m.MobileOnboardingRegisterPage),
  },
  {
    path: 'onboarding/clinic-setup',
    canActivate: [roleGuard],
    data: { roles: ['CLINIC_ADMIN', 'SUPER_ADMIN'] },
    loadComponent: () =>
      import('./pages/onboarding/clinic-setup/clinic-setup.page').then(
        m => m.MobileClinicSetupPage,
      ),
  },
  // Super Admin
  {
    path: 'admin/directory',
    canActivate: [roleGuard],
    data: { roles: ['SUPER_ADMIN'] },
    loadComponent: () =>
      import('./pages/admin/directory/directory.page').then(m => m.MobileSuperAdminDirectoryPage),
  },
  {
    path: 'home',
    canActivate: [authGuard],
    loadComponent: () => import('./home/home.page').then(m => m.HomePage),
  },
  { path: '**', redirectTo: 'login' },
];
