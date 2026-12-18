import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  HostListener,
  inject,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { filter, map } from 'rxjs';
import {
  AppNotification,
  AuthService,
  NotificationCenterService,
} from '@medical-proj/shared-data-access';
import { ThemeService } from '@medical-proj/shared-ui';
import { QrCodeComponent } from '../qr-code/qr-code.component';
import { getDefaultRouteForRole } from '../../../core/guards/role.guard';

export interface MobileNavTab {
  label: string;
  route: string;
}

@Component({
  selector: 'app-mobile-nav',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive, QrCodeComponent],
  templateUrl: './mobile-nav.component.html',
  styleUrl: './mobile-nav.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MobileNavComponent {
  readonly authService = inject(AuthService);
  readonly notifCenter = inject(NotificationCenterService);
  readonly theme = inject(ThemeService);
  private readonly router = inject(Router);
  private readonly elementRef = inject(ElementRef<HTMLElement>);

  readonly isMenuOpen = signal(false);
  readonly isNotifOpen = signal(false);

  private readonly currentUrl = toSignal(
    this.router.events.pipe(
      filter(e => e instanceof NavigationEnd),
      map(e => (e as NavigationEnd).urlAfterRedirects),
    ),
    { initialValue: this.router.url },
  );

  readonly isVisible = computed(() => {
    const url = this.currentUrl() || '/';
    if (!this.authService.isAuthenticated()) return false;
    return !url.startsWith('/login') && !url.startsWith('/change-password');
  });

  readonly userInitials = computed(() => {
    const user = this.authService.currentUser();
    const raw = user?.name || user?.email || user?.phone || 'U';
    return raw.slice(0, 2).toUpperCase();
  });

  readonly qrSlug = computed(() => {
    const user = this.authService.currentUser();
    return user?.clinicId || user?.organizationId || user?.id || 'city-care-indiranagar';
  });

  readonly showBookingQr = computed(() => {
    const role = this.authService.currentUser()?.role;
    return role === 'DOCTOR' || role === 'CLINIC_ADMIN';
  });

  readonly tabs = computed<MobileNavTab[]>(() => {
    const role = this.authService.currentUser()?.role;
    switch (role) {
      case 'PATIENT':
        return [
          { label: 'Search', route: '/search' },
          { label: 'My Bookings', route: '/bookings' },
          { label: 'Wallet', route: '/wallet' },
        ];
      case 'DOCTOR':
        return [
          { label: 'Dashboard', route: '/doctor/dashboard' },
          { label: 'Queue', route: '/doctor/queue' },
          { label: 'Schedule', route: '/doctor/schedule' },
          { label: 'OPD', route: '/sessions/new' },
        ];
      case 'RECEPTIONIST':
        return [
          { label: 'Roster', route: '/reception/roster' },
          { label: 'Walk-In', route: '/reception/walkin-booking' },
          { label: 'Proxy', route: '/reception/proxy-queue' },
          { label: 'Ledger', route: '/reception/cash-ledger' },
          { label: 'OPD', route: '/sessions/new' },
        ];
      case 'CLINIC_ADMIN':
        return [
          { label: 'Dashboard', route: '/clinic-admin/dashboard' },
          { label: 'Setup', route: '/onboarding/clinic-setup' },
          { label: 'Roster', route: '/reception/roster' },
          { label: 'OPD', route: '/sessions/new' },
        ];
      case 'ONBOARDING_PARTNER':
        return [
          { label: 'Partner', route: '/partner' },
          { label: 'Onboard', route: '/onboarding/register' },
        ];
      case 'SUPER_ADMIN':
        return [
          { label: 'Directory', route: '/admin/directory' },
          { label: 'Onboard', route: '/onboarding/register' },
          { label: 'OPD', route: '/sessions/new' },
        ];
      default:
        return [];
    }
  });

  readonly manageRoute = computed(() =>
    getDefaultRouteForRole(this.authService.currentUser()?.role),
  );

  toggleMenu(): void {
    this.isNotifOpen.set(false);
    this.isMenuOpen.update(v => !v);
  }

  toggleNotifications(): void {
    this.isMenuOpen.set(false);
    this.isNotifOpen.update(v => !v);
    if (this.isNotifOpen()) {
      this.notifCenter.requestPermission();
      this.notifCenter.refresh();
    }
  }

  openNotification(item: AppNotification): void {
    this.notifCenter.markRead(item.id);
    this.isNotifOpen.set(false);
    if (item.route) {
      void this.router.navigateByUrl(item.route);
    }
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (!this.isMenuOpen() && !this.isNotifOpen()) return;
    if (!this.elementRef.nativeElement.contains(event.target as Node)) {
      this.isMenuOpen.set(false);
      this.isNotifOpen.set(false);
    }
  }

  navigateTo(route: string): void {
    this.isMenuOpen.set(false);
    void this.router.navigate([route]);
  }

  signOut(): void {
    this.isMenuOpen.set(false);
    this.authService.logout();
    void this.router.navigate(['/login']);
  }
}
