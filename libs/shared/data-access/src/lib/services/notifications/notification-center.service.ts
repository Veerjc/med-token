import { computed, effect, inject, Injectable, PLATFORM_ID, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { ApiResponse } from '@medical-proj/shared-models';
import { AuthService } from '../auth/auth.service';
import { QueueSocketService } from '../queue/queue-socket.service';

export interface AppNotification {
  id: string;
  userId: string;
  role: string;
  title: string;
  message: string;
  type: string;
  route?: string | null;
  isRead: boolean;
  createdAt: string;
}

@Injectable({
  providedIn: 'root',
})
export class NotificationCenterService {
  private readonly http = inject(HttpClient);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly authService = inject(AuthService);
  private readonly socketService = inject(QueueSocketService);

  readonly notifications = signal<AppNotification[]>([]);
  readonly unreadCount = signal<number>(0);
  readonly unreadBadge = computed(() => {
    const count = this.unreadCount();
    return count > 99 ? '99+' : String(count);
  });

  constructor() {
    if (isPlatformBrowser(this.platformId)) {
      this.socketService.onNotificationNew$.subscribe(raw => {
        const item: AppNotification = {
          id: String(raw['id'] || `ntf-${Date.now()}`),
          userId: String(raw['userId'] || ''),
          role: String(raw['role'] || ''),
          title: String(raw['title'] || 'MedToken Update'),
          message: String(raw['message'] || ''),
          type: String(raw['type'] || 'INFO'),
          route: raw['route'] ? String(raw['route']) : null,
          isRead: false,
          createdAt: String(raw['createdAt'] || new Date().toISOString()),
        };
        this.notifications.update(list => [item, ...list].slice(0, 40));
        this.unreadCount.update(c => c + 1);
        this.dispatchSystemNotification(item);
      });

      effect(() => {
        const user = this.authService.currentUser();
        if (user?.id) {
          this.socketService.joinUser(user.id);
          this.refresh();
          this.requestPermission();
        } else {
          this.notifications.set([]);
          this.unreadCount.set(0);
        }
      });
    }
  }

  refresh(): void {
    if (!this.authService.accessToken()) return;
    this.http
      .get<ApiResponse<{ notifications: AppNotification[]; unreadCount: number }>>(
        '/api/notifications',
      )
      .subscribe({
        next: res => {
          if (res.data) {
            this.notifications.set(res.data.notifications ?? []);
            this.unreadCount.set(res.data.unreadCount ?? 0);
          }
        },
      });
  }

  markRead(id: string): void {
    const target = this.notifications().find(n => n.id === id);
    if (!target || target.isRead) return;

    this.notifications.update(list => list.map(n => (n.id === id ? { ...n, isRead: true } : n)));
    this.unreadCount.update(c => Math.max(0, c - 1));

    this.http
      .patch<ApiResponse<{ unreadCount: number }>>(`/api/notifications/${id}/read`, {})
      .subscribe({
        next: res => {
          if (res.data) this.unreadCount.set(res.data.unreadCount);
        },
      });
  }

  markAllRead(): void {
    this.notifications.update(list => list.map(n => ({ ...n, isRead: true })));
    this.unreadCount.set(0);
    this.http
      .patch<ApiResponse<{ unreadCount: number }>>('/api/notifications/read-all', {})
      .subscribe();
  }

  clearAll(): void {
    this.notifications.set([]);
    this.unreadCount.set(0);
    this.http.delete<ApiResponse<{ unreadCount: number }>>('/api/notifications/clear').subscribe();
  }

  requestPermission(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    if (typeof window !== 'undefined' && 'Notification' in window) {
      if (Notification.permission === 'default') {
        void Notification.requestPermission().catch(() => undefined);
      }
    }
    if (Capacitor.isNativePlatform()) {
      void LocalNotifications.requestPermissions().catch(() => undefined);
    }
  }

  private dispatchSystemNotification(item: AppNotification): void {
    if (!isPlatformBrowser(this.platformId) || typeof window === 'undefined') return;

    // 1. Native Capacitor Local Notification (Android/iOS minimized/background)
    if (Capacitor.isNativePlatform()) {
      void LocalNotifications.schedule({
        notifications: [
          {
            id: Math.floor(Date.now() % 2147483647),
            title: item.title,
            body: item.message,
          },
        ],
      }).catch(() => undefined);
    }

    // 2. Browser Notification API (Web minimized/background tab)
    if ('Notification' in window && Notification.permission === 'granted') {
      try {
        new Notification(item.title, { body: item.message });
      } catch {
        // Ignore if browser restricts notification constructor
      }
    }
  }
}
