import { Controller, Get, Param, ParseUUIDPipe, Query, Req, UseGuards } from '@nestjs/common';
import { AuthGuard, AuthenticatedRequest } from '../auth/guards/auth.guard';
import { RolesGuard } from '../user/guards/roles.guard';
import { Roles } from '../user/decorators/roles.decorator';
import { ListInternshipsUseCase } from '../../application/use-cases/internship/list-internships.use-case';
import { GetInternshipUseCase } from '../../application/use-cases/internship/get-internship.use-case';
import { GetInternshipHistoryUseCase } from '../../application/use-cases/internship/get-internship-history.use-case';
import { UserRole } from '../../domain/value-objects/role.vo';
import { paginate } from '../../common/pagination/paginate';
import { getInternshipDepartmentId } from './internship-request-context';

@Controller('internships')
@UseGuards(AuthGuard)
export class InternshipQueryController {
  constructor(
    private readonly listInternshipsUseCase: ListInternshipsUseCase,
    private readonly getInternshipUseCase: GetInternshipUseCase,
    private readonly getInternshipHistoryUseCase: GetInternshipHistoryUseCase,
  ) {}

  @Get()
  @Roles(UserRole.STUDENT, UserRole.ACADEMIC)
  @UseGuards(RolesGuard)
  async list(@Req() req: AuthenticatedRequest, @Query('page') page?: string, @Query('pageSize') pageSize?: string) {
    const role = req.user!.role;
    const userId = req.user!.id;
    const departmentId =
      role === UserRole.STUDENT
        ? req.user!.departmentId
        : getInternshipDepartmentId(req);

    if (this.listInternshipsUseCase.executePaginated) {
      return this.listInternshipsUseCase.executePaginated({
        role,
        userId,
        departmentId,
        page,
        pageSize,
      });
    }
    return paginate(await this.listInternshipsUseCase.execute({ role, userId, departmentId }), page, pageSize);
  }

  @Get(':id')
  @Roles(UserRole.STUDENT, UserRole.ACADEMIC)
  @UseGuards(RolesGuard)
  async getById(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.getInternshipUseCase.execute({
      internshipId: id,
      currentUserId: req.user!.id,
      currentUserRole: req.user!.role,
      currentUserDepartmentId: req.user!.departmentId,
    });
  }

  @Get(':id/history')
  @Roles(UserRole.STUDENT, UserRole.ACADEMIC)
  @UseGuards(RolesGuard)
  async history(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.getInternshipHistoryUseCase.execute({
      internshipId: id,
      currentUserId: req.user!.id,
      currentUserRole: req.user!.role,
      currentUserDepartmentId: req.user!.departmentId,
    });
  }
}
