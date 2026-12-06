import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { Response } from 'express';
import { AuthGuard, AuthenticatedRequest } from '../auth/guards/auth.guard';
import { RolesGuard } from '../user/guards/roles.guard';
import { Roles } from '../user/decorators/roles.decorator';
import { UserRole } from '../../domain/value-objects/role.vo';
import { StudentInternshipQueryService } from './student-internship-query.service';
import { StudentPdfService } from './student-pdf.service';

@Controller('student')
@UseGuards(AuthGuard, RolesGuard)
@Roles(UserRole.STUDENT)
export class StudentPdfController {
  constructor(
    private readonly studentInternshipQueryService: StudentInternshipQueryService,
    private readonly studentPdfService: StudentPdfService,
  ) {}

  @Get('internships/:id/documents/basvuru-formu')
  async getBasvuruFormu(
    @Req() req: AuthenticatedRequest,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Res() res: Response,
  ) {
    const pdf = await this.studentPdfService.generateApplicationForm(id, req.user!.id);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'inline; filename="basvuru-formu.pdf"');
    res.send(pdf);
  }

  @Get('internships/:id/documents/staj-defteri')
  async getStajDefteri(
    @Req() req: AuthenticatedRequest,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Res() res: Response,
  ) {
    const pdf = await this.studentPdfService.generateLogbook(id, req.user!.id);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'inline; filename="staj-defteri.pdf"');
    res.send(pdf);
  }

  @Get('internships/:id/documents/sicil-fisi')
  async getSicilFisi(
    @Req() req: AuthenticatedRequest,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Res() res: Response,
  ) {
    const pdf = await this.studentPdfService.generateSicilFisi(id, req.user!.id);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'inline; filename="sicil-fisi.pdf"');
    res.send(pdf);
  }

  @Get('internships/:id/documents/zorunlu-staj-belgesi')
  async getZorunluStajBelgesi(
    @Req() req: AuthenticatedRequest,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Res() res: Response,
  ) {
    const companyName = await this.studentInternshipQueryService.getCompanyNameForInternship(
      id,
      req.user!.id,
    );
    const pdf = await this.studentPdfService.generateMandatoryLetter(req.user!.id, companyName);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      'inline; filename="zorunlu-staj-belgesi.pdf"',
    );
    res.send(pdf);
  }

  @Get('documents/zorunlu-staj-belgesi')
  async getPreApplicationZorunluStajBelgesi(
    @Req() req: AuthenticatedRequest,
    @Res() res: Response,
  ) {
    const pdf = await this.studentPdfService.generatePreApplicationMandatoryLetter(
      req.user!.id,
    );
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      'inline; filename="zorunlu-staj-belgesi.pdf"',
    );
    res.send(pdf);
  }
}
