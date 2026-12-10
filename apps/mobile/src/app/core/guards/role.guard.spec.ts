import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree } from '@angular/router';
import { signal } from '@angular/core';
import { AuthService } from '@medical-proj/shared-data-access';
import { authGuard, getDefaultRouteForRole, guestOnlyGuard, roleGuard } from './role.guard';

describe('mobile role & auth guards', () => {
  let mockAuth: {
    accessToken: ReturnType<typeof signal<string | null>>;
    isAuthenticated: ReturnType<typeof signal<boolean>>;
    currentUser: ReturnType<typeof signal<{ role?: string; mustChangePassword?: boolean } | null>>;
    isTokenExpired: jest.Mock;
    logout: jest.Mock;
  };
  let mockRouter: { createUrlTree: jest.Mock };

  beforeEach(() => {
    mockAuth = {
      accessToken: signal<string | null>(null),
      isAuthenticated: signal<boolean>(false),
      currentUser: signal(null),
      isTokenExpired: jest.fn().mockReturnValue(false),
      logout: jest.fn(),
    };
    mockRouter = {
      createUrlTree: jest.fn((commands: string[]) => commands.join('/') as unknown as UrlTree),
    };

    TestBed.configureTestingModule({
      providers: [
        { provide: AuthService, useValue: mockAuth },
        { provide: Router, useValue: mockRouter },
      ],
    });
  });

  it('should map roles to default mobile routes', () => {
    expect(getDefaultRouteForRole('PATIENT')).toBe('/search');
    expect(getDefaultRouteForRole('DOCTOR')).toBe('/doctor/dashboard');
    expect(getDefaultRouteForRole('RECEPTIONIST')).toBe('/reception/roster');
    expect(getDefaultRouteForRole(null)).toBe('/login');
  });

  it('should redirect expired token to /login in authGuard', () => {
    mockAuth.accessToken.set('expired');
    mockAuth.isAuthenticated.set(true);
    mockAuth.isTokenExpired.mockReturnValue(true);

    const result = TestBed.runInInjectionContext(() =>
      authGuard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot),
    );
    expect(mockAuth.logout).toHaveBeenCalled();
    expect(result).toBe('/login');
  });

  it('should redirect mustChangePassword user to /change-password in roleGuard', () => {
    mockAuth.accessToken.set('valid');
    mockAuth.isAuthenticated.set(true);
    mockAuth.currentUser.set({ role: 'DOCTOR', mustChangePassword: true });

    const result = TestBed.runInInjectionContext(() =>
      roleGuard(
        {
          routeConfig: { path: 'doctor/dashboard' },
          data: { roles: ['DOCTOR'] },
        } as unknown as ActivatedRouteSnapshot,
        {} as RouterStateSnapshot,
      ),
    );
    expect(result).toBe('/change-password');
  });

  it('should allow guestOnlyGuard when unauthenticated', () => {
    const result = TestBed.runInInjectionContext(() =>
      guestOnlyGuard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot),
    );
    expect(result).toBe(true);
  });
});
