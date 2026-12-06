import 'reflect-metadata';
import { RequestMethod } from '@nestjs/common';
import {
  GUARDS_METADATA,
  INTERCEPTORS_METADATA,
  METHOD_METADATA,
  PATH_METADATA,
} from '@nestjs/common/constants';
import { describe, expect, it, vi } from 'vitest';
import type { SubmitInternshipUseCase } from '../../application/use-cases/internship/submit-internship.use-case';
import type { WithdrawInternshipUseCase } from '../../application/use-cases/internship/withdraw-internship.use-case';
import { InternshipStatus } from '../../domain/enums/internship-status.enum';
import { UserRole } from '../../domain/value-objects/role.vo';
import { AuthGuard } from '../auth/guards/auth.guard';
import type { AuthenticatedRequest } from '../auth/guards/auth.guard';
import { CsrfGuard } from '../auth/guards/csrf.guard';
import { ROLES_KEY } from '../user/decorators/roles.decorator';
import { RolesGuard } from '../user/guards/roles.guard';
import type { CreateDraftInternshipDto, UpdateDraftInternshipDto } from './dto/student.dto';
import type { StudentApplicationDocumentService } from './student-application-document.service';
import type { StudentApplicationDraftService } from './student-application-draft.service';
import { StudentApplicationsController } from './student-applications.controller';
import type { StudentInternshipQueryService } from './student-internship-query.service';

describe('Student application route contract', () => {
  it('records the current route paths, methods, roles, guards, and upload interceptor', () => {
    const routes = [
      ['createDraft', 'internships/draft', RequestMethod.POST],
      ['updateDraft', 'internships/:id/draft', RequestMethod.PATCH],
      ['uploadDocument', 'internships/:id/documents', RequestMethod.POST],
      ['deleteDocument', 'internships/:id/documents/:documentId', RequestMethod.DELETE],
      ['submitInternship', 'internships/:id/submit', RequestMethod.POST],
      ['withdrawInternship', 'internships/:id/withdraw', RequestMethod.POST],
    ] as const;

    expect(Reflect.getMetadata(PATH_METADATA, StudentApplicationsController)).toBe('student');
    expect(Reflect.getMetadata(GUARDS_METADATA, StudentApplicationsController)).toEqual([
      AuthGuard,
      RolesGuard,
    ]);
    expect(Reflect.getMetadata(ROLES_KEY, StudentApplicationsController)).toEqual([UserRole.STUDENT]);

    for (const [methodName, path, method] of routes) {
      const handler = StudentApplicationsController.prototype[methodName];
      expect(Reflect.getMetadata(PATH_METADATA, handler)).toBe(path);
      expect(Reflect.getMetadata(METHOD_METADATA, handler)).toBe(method);
      expect(Reflect.getMetadata(GUARDS_METADATA, handler) ?? []).toEqual([CsrfGuard]);
    }

    expect(Reflect.getMetadata(
      INTERCEPTORS_METADATA,
      StudentApplicationsController.prototype.uploadDocument,
    )).toHaveLength(1);
  });

  it('keeps the current operation order and response projections through unified workflow use cases', async () => {
    const order: string[] = [];
    const detail = { id: 'internship-1', status: 'DRAFT' };
    const draftService = {
      createDraft: vi.fn(async () => {
        order.push('create-draft');
        return 'internship-1';
      }),
      updateDraft: vi.fn(async () => {
        order.push('update-draft');
        return 'internship-1';
      }),
    } as unknown as StudentApplicationDraftService;
    const queryService = {
      getInternshipDetail: vi.fn(async () => {
        order.push('load-detail');
        return detail;
      }),
    } as unknown as StudentInternshipQueryService;
    const submitUseCase = {
      execute: vi.fn(async () => {
        order.push('submit');
      }),
    } as unknown as SubmitInternshipUseCase;
    const withdrawUseCase = {
      execute: vi.fn().mockResolvedValue(undefined),
    } as unknown as WithdrawInternshipUseCase;
    const controller = new StudentApplicationsController(
      {} as StudentApplicationDocumentService,
      draftService,
      queryService,
      submitUseCase,
      withdrawUseCase,
    );
    const request = { user: { id: 'student-1' } } as AuthenticatedRequest;

    await expect(controller.createDraft(request, {} as CreateDraftInternshipDto)).resolves.toBe(detail);
    expect(order).toEqual(['create-draft', 'load-detail']);
    expect(draftService.createDraft).toHaveBeenCalledWith('student-1', {});
    expect(queryService.getInternshipDetail).toHaveBeenCalledWith('internship-1', 'student-1');

    order.length = 0;
    await expect(
      controller.updateDraft(request, 'internship-1', {} as UpdateDraftInternshipDto),
    ).resolves.toBe(detail);
    expect(order).toEqual(['update-draft', 'load-detail']);

    order.length = 0;
    await expect(controller.submitInternship(request, 'internship-1')).resolves.toBe(detail);
    expect(order).toEqual(['submit', 'load-detail']);
    expect(submitUseCase.execute).toHaveBeenCalledWith({
      internshipId: 'internship-1',
      currentUserId: 'student-1',
    });

    await expect(controller.withdrawInternship(request, 'internship-1')).resolves.toEqual({
      success: true,
      status: InternshipStatus.WITHDRAWN,
    });
    expect(withdrawUseCase.execute).toHaveBeenCalledWith('internship-1', 'student-1');
  });
});
