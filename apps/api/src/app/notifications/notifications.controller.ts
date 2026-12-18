import { Controller, Delete, Get, Param, Patch, UseGuards } from '@nestjs/common';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { NotificationsService } from './notifications.service';

@Controller('notifications')
@UseGuards(JwtAuthGuard)
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Get()
  async list(@CurrentUser() user: { id: string }) {
    const data = await this.notificationsService.listForUser(user.id);
    return {
      success: true,
      data,
      message: 'Notifications retrieved',
    };
  }

  @Patch(':id/read')
  async markRead(@CurrentUser() user: { id: string }, @Param('id') id: string) {
    const data = await this.notificationsService.markRead(user.id, id);
    return {
      success: true,
      data,
      message: 'Notification marked as read',
    };
  }

  @Patch('read-all')
  async markAllRead(@CurrentUser() user: { id: string }) {
    const data = await this.notificationsService.markAllRead(user.id);
    return {
      success: true,
      data,
      message: 'All notifications marked as read',
    };
  }

  @Delete('clear')
  async clear(@CurrentUser() user: { id: string }) {
    const data = await this.notificationsService.clearForUser(user.id);
    return {
      success: true,
      data,
      message: 'Notifications cleared',
    };
  }
}
