import { Injectable, Logger } from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { QueueGateway } from '../queue/queue.gateway';

export interface NotificationInput {
  title: string;
  message: string;
  type?: string;
  route?: string;
}

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly queueGateway: QueueGateway,
  ) {}

  async listForUser(userId: string) {
    const [notifications, unreadCount] = await Promise.all([
      this.prisma.notification.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: 40,
      }),
      this.prisma.notification.count({
        where: { userId, isRead: false },
      }),
    ]);
    return { notifications, unreadCount };
  }

  async markRead(userId: string, notificationId: string) {
    await this.prisma.notification.updateMany({
      where: { id: notificationId, userId },
      data: { isRead: true },
    });
    const unreadCount = await this.prisma.notification.count({
      where: { userId, isRead: false },
    });
    return { unreadCount };
  }

  async markAllRead(userId: string) {
    await this.prisma.notification.updateMany({
      where: { userId, isRead: false },
      data: { isRead: true },
    });
    return { unreadCount: 0 };
  }

  async clearForUser(userId: string) {
    await this.prisma.notification.deleteMany({
      where: { userId },
    });
    return { unreadCount: 0 };
  }

  async notifyUsers(userIds: string[], input: NotificationInput): Promise<void> {
    const uniqueIds = Array.from(new Set(userIds.filter(Boolean)));
    if (uniqueIds.length === 0) return;

    try {
      const users = await this.prisma.user.findMany({
        where: { id: { in: uniqueIds }, isActive: true },
        select: { id: true, role: true },
      });

      for (const u of users) {
        const created = await this.prisma.notification.create({
          data: {
            userId: u.id,
            role: u.role,
            title: input.title,
            message: input.message,
            type: input.type || 'INFO',
            route: input.route || null,
          },
        });
        this.queueGateway.broadcastUserNotification(u.id, {
          id: created.id,
          userId: created.userId,
          role: created.role,
          title: created.title,
          message: created.message,
          type: created.type,
          route: created.route,
          isRead: created.isRead,
          createdAt: created.createdAt.toISOString(),
        });
      }
    } catch (err) {
      this.logger.warn(`Failed to dispatch notification: ${(err as Error).message}`);
    }
  }

  async notifyClinicRoles(
    clinicId: string,
    roles: UserRole[],
    input: NotificationInput,
  ): Promise<void> {
    if (!clinicId || roles.length === 0) return;
    try {
      const users = await this.prisma.user.findMany({
        where: { clinicId, role: { in: roles }, isActive: true },
        select: { id: true },
      });
      await this.notifyUsers(
        users.map(u => u.id),
        input,
      );
    } catch (err) {
      this.logger.warn(`Failed to query clinic users for notification: ${(err as Error).message}`);
    }
  }
}
