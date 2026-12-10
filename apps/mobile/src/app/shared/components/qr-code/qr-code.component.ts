import {
  Component,
  ChangeDetectionStrategy,
  input,
  signal,
  effect,
  computed,
  PLATFORM_ID,
  inject,
} from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { RouterLink } from '@angular/router';
import * as QRCode from 'qrcode';

@Component({
  selector: 'app-qr-code',
  standalone: true,
  imports: [CommonModule, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './qr-code.component.html',
  styleUrl: './qr-code.component.scss',
})
export class QrCodeComponent {
  private readonly platformId = inject(PLATFORM_ID);

  readonly slug = input.required<string>();
  readonly qrDataUrl = signal<string | null>(null);

  readonly targetUrl = computed(() => {
    const s = this.slug().trim();
    if (isPlatformBrowser(this.platformId) && typeof window !== 'undefined') {
      return `${window.location.origin}/book/${s}`;
    }
    return `/book/${s}`;
  });

  constructor() {
    effect(() => {
      const url = this.targetUrl();
      if (!isPlatformBrowser(this.platformId) || !url) return;
      QRCode.toDataURL(url, { width: 160, margin: 1 })
        .then(dataUrl => this.qrDataUrl.set(dataUrl))
        .catch(() => this.qrDataUrl.set(null));
    });
  }
}
