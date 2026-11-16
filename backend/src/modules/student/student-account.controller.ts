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
import { StudentService } from './student.service';
import { UpdateStudentProfileDto } from './dto/student.dto';

@Controller('student')
@UseGuards(AuthGuard, RolesGuard)
@Roles(UserRole.STUDENT)
export class StudentAccountController {
  constructor(private readonly studentService: StudentService) {}

  @Get('profile')
  async getProfile(@Req() req: AuthenticatedRequest) {
    return this.studentService.getProfile(req.user!.id);
  }

  @Patch('profile')
  @UseGuards(CsrfGuard)
  async updateProfile(
    @Req() req: AuthenticatedRequest,
    @Body() dto: UpdateStudentProfileDto,
  ) {
    return this.studentService.updateProfile(req.user!.id, dto);
  }

  @Get('notifications')
  async getNotifications(@Req() req: AuthenticatedRequest) {
    return this.studentService.getNotifications(req.user!.id);
  }

  @Post('notifications/:id/read')
  @UseGuards(CsrfGuard)
  async markNotificationRead(
    @Req() req: AuthenticatedRequest,
    @Param('id', new ParseUUIDPipe()) id: string,
  ) {
    return this.studentService.markNotificationRead(id, req.user!.id);
  }
}
