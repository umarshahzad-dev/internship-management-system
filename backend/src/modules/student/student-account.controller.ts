import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard, AuthenticatedRequest } from '../auth/guards/auth.guard';
import { CsrfGuard } from '../auth/guards/csrf.guard';
import { RolesGuard } from '../user/guards/roles.guard';
import { Roles } from '../user/decorators/roles.decorator';
import { UserRole } from '../../domain/value-objects/role.vo';
import { StudentProfileService } from './student-profile.service';
import { StudentNotificationsService } from './student-notifications.service';
import { UpdateStudentProfileDto } from './dto/student.dto';

@Controller('student')
@UseGuards(AuthGuard, RolesGuard)
@Roles(UserRole.STUDENT)
export class StudentAccountController {
  constructor(
    private readonly studentProfileService: StudentProfileService,
    private readonly studentNotificationsService: StudentNotificationsService,
  ) {}

  @Get('profile')
  async getProfile(@Req() req: AuthenticatedRequest) {
    return this.studentProfileService.getProfile(req.user!.id);
  }

  @Patch('profile')
  @UseGuards(CsrfGuard)
  async updateProfile(
    @Req() req: AuthenticatedRequest,
    @Body() dto: UpdateStudentProfileDto,
  ) {
    return this.studentProfileService.updateProfile(req.user!.id, dto);
  }

  @Get('notifications')
  async getNotifications(@Req() req: AuthenticatedRequest) {
    return this.studentNotificationsService.getNotifications(req.user!.id);
  }

  @Post('notifications/:id/read')
  @UseGuards(CsrfGuard)
  async markNotificationRead(
    @Req() req: AuthenticatedRequest,
    @Param('id', new ParseUUIDPipe()) id: string,
  ) {
    return this.studentNotificationsService.markNotificationRead(id, req.user!.id);
  }
}
