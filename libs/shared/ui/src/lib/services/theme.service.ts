import { effect, inject, Injectable, PLATFORM_ID, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

export type AppTheme = 'light' | 'dark' | 'system';

@Injectable({
  providedIn: 'root',
})
export class ThemeService {
  private readonly platformId = inject(PLATFORM_ID);

  // The user's explicit preference: 'light', 'dark', or 'system'
  readonly theme = signal<AppTheme>('system');

  // The actual applied mode currently rendered on screen: 'light' or 'dark'
  readonly activeMode = signal<'light' | 'dark'>('light');

  constructor() {
    if (isPlatformBrowser(this.platformId)) {
      // 1. Read previously persisted theme preference
      const savedTheme = (localStorage.getItem('med_theme') as AppTheme) || 'system';
      this.theme.set(savedTheme);
      this.applyTheme(savedTheme);

      // 3. Listen to OS system preference toggles (e.g. Day/Night auto-shift)
      if (typeof window !== 'undefined' && window.matchMedia) {
        window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
          if (this.theme() === 'system') {
            this.applyTheme('system');
          }
        });
      }
    }
  }

  /**
   * Explicitly set the theme
   */
  setTheme(theme: AppTheme): void {
    this.theme.set(theme);
    if (isPlatformBrowser(this.platformId)) {
      localStorage.setItem('med_theme', theme);
      this.applyTheme(theme);
    }
  }
  /**
   * Toggle between light and dark
   */
  toggleTheme(): void {
    const next = this.activeMode() === 'light' ? 'dark' : 'light';
    this.setTheme(next);
  }

  /**
   * Internal helper to resolve 'system' into 'light' or 'dark' and apply to <html>
   */
  private applyTheme(theme: AppTheme): void {
    let mode: 'light' | 'dark' = 'light';
    if (theme === 'system') {
      const hasMatchMedia =
        typeof window !== 'undefined' && typeof window.matchMedia === 'function';
      mode =
        hasMatchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches
          ? 'dark'
          : 'light';
    } else {
      mode = theme;
    }
    this.activeMode.set(mode);
    document.documentElement.setAttribute('data-theme', mode);
  }
}
