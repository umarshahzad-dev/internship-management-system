import 'reflect-metadata';
import { describe, expect, it } from 'vitest';
import { GUARDS_METADATA } from '@nestjs/common/constants';
import { ROLES_KEY } from './user/decorators/roles.decorator';
import { AuthGuard } from './auth/guards/auth.guard';
import { CsrfGuard } from './auth/guards/csrf.guard';
import { RolesGuard } from './user/guards/roles.guard';
import { StudentFileController } from './student-file/student-file.controller';
import { UserRole } from '../domain/value-objects/role.vo';
import { InternshipController } from './internship/internship.controller';
import { InternshipQueryController } from './internship/internship-query.controller';
import { InternshipDocumentsController } from './internship/internship-documents.controller';
import { StudentPdfController } from './student/student-pdf.controller';
import { ApplicationDocumentController } from './application-document/application-document.controller';
import { DailyLogController } from './daily-log/daily-log.controller';
import { EmployerEvaluationController } from './employer-evaluation/employer-evaluation.controller';
import { ScoringController } from './scoring/scoring.controller';
import { SgkController } from './sgk/sgk.controller';
import { CompanyController } from './company/company.controller';
import { DocumentTypeController } from './document-type/document-type.controller';
import { AcademicCalendarController } from './calendar/academic-calendar.controller';
import { HolidayController } from './holiday/holiday.controller';
import { AcademicController } from './academic/academic.controller';

function rolesFor(controller: object, method: string): UserRole[] {
  return Reflect.getMetadata(ROLES_KEY, (controller as Record<string, object>)[method]) ?? [];
}

function classRolesFor(controller: object): UserRole[] {
  return Reflect.getMetadata(ROLES_KEY, controller) ?? [];
}

describe('Priority 0/1 authorization contract', () => {
  it('restricts internship records and review data to Student and Academic roles', () => {
    expect(rolesFor(InternshipQueryController.prototype, 'list')).toEqual([
      UserRole.STUDENT,
      UserRole.ACADEMIC,
    ]);
    expect(rolesFor(InternshipQueryController.prototype, 'getById')).toEqual([
      UserRole.STUDENT,
      UserRole.ACADEMIC,
    ]);
    expect(rolesFor(InternshipQueryController.prototype, 'history')).toEqual([
      UserRole.STUDENT,
      UserRole.ACADEMIC,
    ]);
    expect(rolesFor(ApplicationDocumentController.prototype, 'list')).toEqual([
      UserRole.STUDENT,
      UserRole.ACADEMIC,
    ]);
    expect(rolesFor(DailyLogController.prototype, 'list')).toEqual([
      UserRole.STUDENT,
      UserRole.ACADEMIC,
    ]);
    expect(rolesFor(EmployerEvaluationController.prototype, 'getEvaluation')).toEqual([
      UserRole.STUDENT,
      UserRole.ACADEMIC,
    ]);
    expect(rolesFor(ScoringController.prototype, 'getGrade')).toEqual([
      UserRole.STUDENT,
      UserRole.ACADEMIC,
    ]);
  });

  it('reserves operational SGK work for Administrative staff', () => {
    for (const method of ['list', 'listByDepartment', 'createRecord', 'uploadDocument', 'uploadDocumentCanonical', 'updateStatus', 'history', 'transitionToOngoing', 'exportExcel']) {
      expect(rolesFor(SgkController.prototype, method)).toEqual([
        UserRole.ADMINISTRATIVE,
      ]);
    }
  });

  it('reserves administrative configuration mutations for Admin', () => {
    for (const method of ['create', 'update', 'deactivate', 'importCompanies']) {
      expect(rolesFor(CompanyController.prototype, method)).toEqual([UserRole.ADMIN]);
    }
    for (const method of ['create', 'update', 'delete', 'uploadTemplate']) {
      expect(rolesFor(DocumentTypeController.prototype, method)).toEqual([UserRole.ACADEMIC]);
    }
    expect(rolesFor(AcademicCalendarController.prototype, 'list')).toEqual([
      UserRole.STUDENT,
      UserRole.ACADEMIC,
      UserRole.ADMIN,
    ]);
    expect(rolesFor(HolidayController.prototype, 'list')).toEqual([
      UserRole.STUDENT,
      UserRole.ACADEMIC,
      UserRole.ADMIN,
    ]);
  });

  it('keeps lifecycle and Sicil Fişi actions with Academic staff', () => {
    expect(rolesFor(InternshipController.prototype, 'finalize')).toEqual([
      UserRole.ACADEMIC,
    ]);
    expect(rolesFor(InternshipDocumentsController.prototype, 'getSicilFisi')).toEqual([
      UserRole.ACADEMIC,
      UserRole.STUDENT,
    ]);
  });

  it('exposes the official document ecosystem to the documented roles', () => {
    expect(rolesFor(InternshipDocumentsController.prototype, 'getZorunluStajBelgesi')).toEqual([
      UserRole.STUDENT,
      UserRole.ACADEMIC,
      UserRole.ADMIN,
    ]);
    expect(rolesFor(InternshipDocumentsController.prototype, 'getApplicationForm')).toEqual([
      UserRole.STUDENT,
      UserRole.ACADEMIC,
      UserRole.ADMINISTRATIVE,
    ]);
    expect(rolesFor(DailyLogController.prototype, 'generateDefter')).toEqual([
      UserRole.STUDENT,
      UserRole.ACADEMIC,
    ]);
    expect(rolesFor(InternshipDocumentsController.prototype, 'downloadDocument')).toEqual([
      UserRole.ACADEMIC,
      UserRole.ADMINISTRATIVE,
      UserRole.ADMIN,
    ]);
  });

  it('restricts all Academic portal endpoints to UserRole.ACADEMIC', () => {
    expect(classRolesFor(AcademicController)).toEqual([UserRole.ACADEMIC]);
  });

  it('keeps Student PDF endpoints restricted to UserRole.STUDENT', () => {
    expect(classRolesFor(StudentPdfController)).toEqual([UserRole.STUDENT]);
  });

  it('enforces RolesGuard and CsrfGuard on CompanyController.verify and StudentFileController routes', () => {
    expect(Reflect.getMetadata(GUARDS_METADATA, CompanyController)).toEqual([AuthGuard, RolesGuard]);
    expect(rolesFor(CompanyController.prototype, 'verify')).toEqual([UserRole.ADMIN]);
    expect(Reflect.getMetadata(GUARDS_METADATA, CompanyController.prototype.verify)).toEqual([
      RolesGuard,
      CsrfGuard,
    ]);
    expect(Reflect.getMetadata(GUARDS_METADATA, StudentFileController)).toEqual([
      AuthGuard,
      RolesGuard,
    ]);
    expect(rolesFor(StudentFileController.prototype, 'getForAdministrative')).toEqual([
      UserRole.ADMINISTRATIVE,
      UserRole.ADMIN,
    ]);
    expect(rolesFor(StudentFileController.prototype, 'getForAcademic')).toEqual([
      UserRole.ACADEMIC,
      UserRole.ADMIN,
    ]);
  });
});
