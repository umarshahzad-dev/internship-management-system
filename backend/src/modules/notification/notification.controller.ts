import {
  Controller,
  Get,
  Post,
  Param,
  ParseUUIDPipe,
  Req,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard, AuthenticatedRequest } from '../auth/guards/auth.guard';
import { CsrfGuard } from '../auth/guards/csrf.guard';
import { NotificationService } from '../../application/services/notification.service';

@Controller('notifications')
@UseGuards(AuthGuard)
export class NotificationController {
  constructor(private readonly notificationService: NotificationService) {}

  @Get()
  async getMyNotifications(@Req() req: AuthenticatedRequest) {
    return this.notificationService.getMyNotifications(
      req.user!.id,
      req.user!.email,
    );
  }

  @Post(':id/read')
  @UseGuards(CsrfGuard)
  async markRead(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.notificationService.markRead(
      id,
      req.user!.id,
      req.user!.email,
    );
  }

  @Post('read-all')
  @UseGuards(CsrfGuard)
  async markAllRead(@Req() req: AuthenticatedRequest) {
    return this.notificationService.markAllRead(
      req.user!.id,
      req.user!.email,
    );
  }
}
