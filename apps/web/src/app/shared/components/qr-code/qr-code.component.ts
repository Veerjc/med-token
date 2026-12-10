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
  selector: 'med-qr-code',
  standalone: true,
  imports: [CommonModule, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="qr-card">
      @if (qrDataUrl()) {
        <img [src]="qrDataUrl()" [alt]="'QR Code for ' + slug()" class="qr-image" />
      } @else {
        <div class="qr-placeholder">Generating QR...</div>
      }
      <a [routerLink]="['/book', slug()]" class="qr-link">/book/{{ slug() }}</a>
    </div>
  `,
  styles: [
    `
      .qr-card {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 6px;
        padding: 10px;
        border: 1px solid #e2e8f0;
        border-radius: 10px;
        background: #f8fafc;
      }
      .qr-image {
        width: 132px;
        height: 132px;
        border-radius: 6px;
        background: #ffffff;
      }
      .qr-placeholder {
        width: 132px;
        height: 132px;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 11px;
        color: #64748b;
      }
      .qr-link {
        font-size: 11px;
        font-family: monospace;
        color: #0284c7;
        text-decoration: none;
        word-break: break-all;

        &:hover {
          text-decoration: underline;
        }
      }
    `,
  ],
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
