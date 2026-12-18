import {
  Component,
  ChangeDetectionStrategy,
  ElementRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { filter, map } from 'rxjs';
import {
  AppNotification,
  AuthService,
  NotificationCenterService,
} from '@medical-proj/shared-data-access';
import { ThemeService } from '@medical-proj/shared-ui';
import { QrCodeComponent } from '../qr-code/qr-code.component';
import { getDefaultRouteForRole } from '../../../core/guards/role.guard';

interface NavLinkItem {
  label: string;
  route: string;
}

@Component({
  selector: 'med-header-nav',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive, QrCodeComponent],
  templateUrl: './header-nav.component.html',
  styleUrl: './header-nav.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:click)': 'onDocumentClick($event)',
  },
})
export class HeaderNavComponent {
  readonly authService = inject(AuthService);
  readonly notifCenter = inject(NotificationCenterService);
  readonly theme = inject(ThemeService);
  private readonly router = inject(Router);
  private readonly el = inject(ElementRef<HTMLElement>);

  readonly isMenuOpen = signal<boolean>(false);
  readonly isNotifOpen = signal<boolean>(false);

  private readonly currentUrl = toSignal(
    this.router.events.pipe(
      filter((e): e is NavigationEnd => e instanceof NavigationEnd),
      map(e => e.urlAfterRedirects),
    ),
    { initialValue: this.router.url },
  );

  readonly isVisible = computed(() => {
    const url = this.currentUrl();
    if (url.startsWith('/login') || url.startsWith('/change-password')) {
      return false;
    }
    return this.authService.isAuthenticated();
  });

  readonly homeRoute = computed(() => getDefaultRouteForRole(this.authService.currentUser()?.role));

  readonly userInitials = computed(() => {
    const user = this.authService.currentUser();
    const label = user?.name || user?.email || 'U';
    return label.trim().slice(0, 2).toUpperCase();
  });

  readonly qrSlug = computed(() => {
    const user = this.authService.currentUser();
    return user?.clinicId || user?.organizationId || user?.id || 'city-care-indiranagar';
  });

  readonly showBookingQr = computed(() => {
    const role = this.authService.currentUser()?.role;
    return role === 'DOCTOR' || role === 'CLINIC_ADMIN';
  });

  readonly navLinks = computed<NavLinkItem[]>(() => {
    const role = this.authService.currentUser()?.role;
    switch (role) {
      case 'SUPER_ADMIN':
        return [
          { label: 'Directory', route: '/admin/directory' },
          { label: 'Onboarding', route: '/onboarding/register' },
          { label: 'OPD', route: '/sessions/new' },
        ];
      case 'CLINIC_ADMIN':
        return [
          { label: 'Dashboard', route: '/clinic-admin/dashboard' },
          { label: 'Clinic Setup', route: '/onboarding/clinic-setup' },
          { label: 'Reception', route: '/reception/roster' },
          { label: 'OPD', route: '/sessions/new' },
        ];
      case 'ONBOARDING_PARTNER':
        return [
          { label: 'Partner Home', route: '/partner' },
          { label: 'Onboard Clinic', route: '/onboarding/register' },
        ];
      case 'DOCTOR':
        return [
          { label: 'Dashboard', route: '/doctor/dashboard' },
          { label: 'Live Queue', route: '/doctor/queue' },
          { label: 'Schedule', route: '/doctor/schedule' },
          { label: 'OPD', route: '/sessions/new' },
        ];
      case 'RECEPTIONIST':
        return [
          { label: 'Roster', route: '/reception/roster' },
          { label: 'Walk-In', route: '/reception/walkin-booking' },
          { label: 'Proxy Queue', route: '/reception/proxy-queue' },
          { label: 'Cash Ledger', route: '/reception/cash-ledger' },
          { label: 'OPD', route: '/sessions/new' },
        ];
      case 'PATIENT':
        return [
          { label: 'Search', route: '/search' },
          { label: 'My Bookings', route: '/bookings' },
          { label: 'Wallet & History', route: '/wallet' },
        ];
      default:
        return [];
    }
  });

  readonly manageRoute = computed(() => {
    const role = this.authService.currentUser()?.role;
    if (role === 'CLINIC_ADMIN') return '/onboarding/clinic-setup';
    if (role === 'DOCTOR') return '/doctor/schedule';
    if (role === 'SUPER_ADMIN') return '/admin/directory';
    return this.homeRoute();
  });

  readonly historyRoute = computed(() => {
    const role = this.authService.currentUser()?.role;
    if (role === 'PATIENT') return '/wallet';
    if (role === 'RECEPTIONIST' || role === 'CLINIC_ADMIN') return '/reception/cash-ledger';
    if (role === 'DOCTOR') return '/doctor/dashboard';
    return this.homeRoute();
  });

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

  onDocumentClick(event: MouseEvent): void {
    if (!this.isMenuOpen() && !this.isNotifOpen()) return;
    const actionsWrap = this.el.nativeElement.querySelector('.nav-actions-wrap');
    if (actionsWrap && !actionsWrap.contains(event.target as Node)) {
      this.isMenuOpen.set(false);
      this.isNotifOpen.set(false);
    }
  }

  navigateTo(route: string): void {
    this.isMenuOpen.set(false);
    this.router.navigate([route]);
  }

  signOut(): void {
    this.isMenuOpen.set(false);
    this.authService.logout();
    this.router.navigate(['/login']);
  }
}
