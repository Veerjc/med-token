import { inject, Injectable, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser, Location } from '@angular/common';
import { Capacitor } from '@capacitor/core';
import { Haptics } from '@capacitor/haptics';
import { AuthService } from '@medical-proj/shared-data-access';

@Injectable({
  providedIn: 'root',
})
export class NativeBridgeService {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly authService = inject(AuthService);
  private readonly location = inject(Location);
  private initialized = false;

  init(): void {
    if (this.initialized || !isPlatformBrowser(this.platformId)) {
      return;
    }
    this.initialized = true;

    // Check JWT expiry whenever app returns to foreground
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') {
          this.checkSessionValidity();
        }
      });
    }

    if (Capacitor.isNativePlatform() && typeof window !== 'undefined') {
      const capApp = (
        window as unknown as {
          Capacitor?: {
            Plugins?: {
              App?: {
                addListener?: (event: string, cb: (state: { isActive?: boolean }) => void) => void;
              };
            };
          };
        }
      ).Capacitor?.Plugins?.App;

      capApp?.addListener?.('appStateChange', state => {
        if (state?.isActive) {
          this.checkSessionValidity();
        }
      });

      capApp?.addListener?.('backButton', () => {
        this.location.back();
      });
    }
  }

  checkSessionValidity(): void {
    const token = this.authService.accessToken();
    if (token && this.authService.isTokenExpired(token)) {
      this.authService.handleSessionExpired();
    }
  }

  triggerHaptic(durationOrPattern: number | number[] = 25): void {
    if (!isPlatformBrowser(this.platformId)) return;
    if (Capacitor.isNativePlatform()) {
      const ms = Array.isArray(durationOrPattern)
        ? durationOrPattern.reduce((sum, v) => sum + v, 0)
        : durationOrPattern;
      void Haptics.vibrate({ duration: Math.min(Math.max(ms, 50), 1000) }).catch(() => undefined);
      return;
    }
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(durationOrPattern);
    }
  }
}
