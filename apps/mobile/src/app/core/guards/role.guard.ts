import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '@medical-proj/shared-data-access';

export function getDefaultRouteForRole(role?: string | null): string {
  switch (role) {
    case 'SUPER_ADMIN':
      return '/admin/directory';
    case 'ONBOARDING_PARTNER':
      return '/partner';
    case 'CLINIC_ADMIN':
      return '/clinic-admin/dashboard';
    case 'DOCTOR':
      return '/doctor/dashboard';
    case 'RECEPTIONIST':
      return '/reception/roster';
    case 'PATIENT':
      return '/search';
    default:
      return '/login';
  }
}

export const guestOnlyGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  const token = authService.accessToken();
  if (token && authService.isTokenExpired(token)) {
    authService.logout();
    return true;
  }

  if (!authService.isAuthenticated()) {
    return true;
  }

  const user = authService.currentUser();
  if (user?.mustChangePassword) {
    return router.createUrlTree(['/change-password']);
  }

  return router.createUrlTree([getDefaultRouteForRole(user?.role)]);
};

export const authGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  const token = authService.accessToken();
  if (token && authService.isTokenExpired(token)) {
    authService.logout();
    return router.createUrlTree(['/login']);
  }

  if (authService.isAuthenticated()) {
    return true;
  }

  return router.createUrlTree(['/login']);
};

export const roleGuard: CanActivateFn = route => {
  const authService = inject(AuthService);
  const router = inject(Router);

  const token = authService.accessToken();
  if (token && authService.isTokenExpired(token)) {
    authService.logout();
    return router.createUrlTree(['/login']);
  }

  if (!authService.isAuthenticated()) {
    return router.createUrlTree(['/login']);
  }

  const user = authService.currentUser();
  const targetPath = route.routeConfig?.path;
  if (user?.mustChangePassword && targetPath !== 'change-password') {
    return router.createUrlTree(['/change-password']);
  }

  const allowedRoles = route.data?.['roles'] as string[] | undefined;
  if (!allowedRoles || allowedRoles.length === 0) {
    return true;
  }

  const userRole = user?.role;
  if (userRole && allowedRoles.includes(userRole)) {
    return true;
  }

  return router.createUrlTree([getDefaultRouteForRole(userRole)]);
};
