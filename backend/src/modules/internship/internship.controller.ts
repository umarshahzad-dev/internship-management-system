import {
  Body,
  Controller,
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
import { CreateDraftInternshipUseCase } from '../../application/use-cases/internship/create-draft-internship.use-case';
import { UpdateDraftInternshipUseCase } from '../../application/use-cases/internship/update-draft-internship.use-case';
import { SubmitInternshipUseCase } from '../../application/use-cases/internship/submit-internship.use-case';
import { WithdrawInternshipUseCase } from '../../application/use-cases/internship/withdraw-internship.use-case';
import { ApproveInternshipUseCase } from '../../application/use-cases/internship/approve-internship.use-case';
import { RejectInternshipUseCase } from '../../application/use-cases/internship/reject-internship.use-case';
import { RequestRevisionInternshipUseCase } from '../../application/use-cases/internship/request-revision-internship.use-case';
import { CompleteInternshipUseCase } from '../../application/use-cases/internship/complete-internship.use-case';
import { FinalizeInternshipUseCase } from '../../application/use-cases/internship/finalize-internship.use-case';
import { CreateDraftInternshipDto } from './dto/create-draft-internship.dto';
import { UpdateDraftInternshipDto } from './dto/update-draft-internship.dto';
import { RejectInternshipDto } from './dto/reject-internship.dto';
import { RequestRevisionInternshipDto } from './dto/request-revision-internship.dto';
import { UserRole } from '../../domain/value-objects/role.vo';
import { getInternshipDepartmentId } from './internship-request-context';

@Controller('internships')
@UseGuards(AuthGuard)
export class InternshipController {
  constructor(
    private readonly createDraftInternshipUseCase: CreateDraftInternshipUseCase,
    private readonly updateDraftInternshipUseCase: UpdateDraftInternshipUseCase,
    private readonly submitInternshipUseCase: SubmitInternshipUseCase,
    private readonly withdrawInternshipUseCase: WithdrawInternshipUseCase,
    private readonly approveInternshipUseCase: ApproveInternshipUseCase,
    private readonly rejectInternshipUseCase: RejectInternshipUseCase,
    private readonly requestRevisionInternshipUseCase: RequestRevisionInternshipUseCase,
    private readonly completeInternshipUseCase: CompleteInternshipUseCase,
    private readonly finalizeInternshipUseCase: FinalizeInternshipUseCase,
  ) {}

  @Post()
  @Roles(UserRole.STUDENT)
  @UseGuards(RolesGuard, CsrfGuard)
  async create(
    @Req() req: AuthenticatedRequest,
    @Body() dto: CreateDraftInternshipDto,
  ) {
    const departmentId = getInternshipDepartmentId(req);
    return this.createDraftInternshipUseCase.execute({
      studentId: req.user!.id,
      departmentId,
      companyId: dto.companyId,
      startDate: new Date(dto.startDate),
      endDate: new Date(dto.endDate),
    });
  }

  @Patch(':id')
  @Roles(UserRole.STUDENT)
  @UseGuards(RolesGuard, CsrfGuard)
  async update(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Req() req: AuthenticatedRequest,
    @Body() dto: UpdateDraftInternshipDto,
  ) {
    return this.updateDraftInternshipUseCase.execute({
      internshipId: id,
      currentUserId: req.user!.id,
      companyId: dto.companyId,
      startDate: dto.startDate ? new Date(dto.startDate) : undefined,
      endDate: dto.endDate ? new Date(dto.endDate) : undefined,
    });
  }

  @Post(':id/submit')
  @Roles(UserRole.STUDENT)
  @UseGuards(RolesGuard, CsrfGuard)
  async submit(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Req() req: AuthenticatedRequest,
  ) {
    await this.submitInternshipUseCase.execute({
      internshipId: id,
      currentUserId: req.user!.id,
    });
    return { message: 'Application submitted' };
  }

  @Post(':id/withdraw')
  @Roles(UserRole.STUDENT)
  @UseGuards(RolesGuard, CsrfGuard)
  async withdraw(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Req() req: AuthenticatedRequest,
  ) {
    await this.withdrawInternshipUseCase.execute(id, req.user!.id);
    return { message: 'Application withdrawn' };
  }

  @Post(':id/approve')
  @Roles(UserRole.ACADEMIC)
  @UseGuards(RolesGuard, CsrfGuard)
  async approve(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Req() req: AuthenticatedRequest,
  ) {
    await this.approveInternshipUseCase.execute(id, req.user!.id, getInternshipDepartmentId(req));
    return { message: 'Application approved' };
  }

  @Post(':id/reject')
  @Roles(UserRole.ACADEMIC)
  @UseGuards(RolesGuard, CsrfGuard)
  async reject(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Req() req: AuthenticatedRequest,
    @Body() dto: RejectInternshipDto,
  ) {
    await this.rejectInternshipUseCase.execute({
      internshipId: id,
      academicId: req.user!.id,
      academicDepartmentId: getInternshipDepartmentId(req),
      reason: dto.reason,
    });
    return { message: 'Application rejected' };
  }

  @Post(':id/request-revision')
  @Roles(UserRole.ACADEMIC)
  @UseGuards(RolesGuard, CsrfGuard)
  async requestRevision(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Req() req: AuthenticatedRequest,
    @Body() dto: RequestRevisionInternshipDto,
  ) {
    await this.requestRevisionInternshipUseCase.execute({
      internshipId: id,
      academicId: req.user!.id,
      academicDepartmentId: getInternshipDepartmentId(req),
      reason: dto.reason,
    });
    return { message: 'Revision requested' };
  }

  @Post(':id/complete')
  @Roles(UserRole.STUDENT)
  @UseGuards(RolesGuard, CsrfGuard)
  async complete(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Req() req: AuthenticatedRequest,
  ) {
    await this.completeInternshipUseCase.execute(id, req.user!.id);
    return { success: true };
  }

  @Post(':id/finalize')
  @Roles(UserRole.ACADEMIC)
  @UseGuards(RolesGuard, CsrfGuard)
  async finalize(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Req() req: AuthenticatedRequest,
  ) {
    const departmentId = getInternshipDepartmentId(req);
    await this.finalizeInternshipUseCase.execute({
      internshipId: id,
      userId: req.user!.id,
      departmentId,
    });
    return { success: true };
  }

}
