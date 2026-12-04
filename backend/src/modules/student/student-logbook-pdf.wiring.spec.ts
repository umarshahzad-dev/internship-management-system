import { MODULE_METADATA } from '@nestjs/common/constants';
import type { Provider } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { describe, expect, it, vi } from 'vitest';
import { GenerateStajDefteriUseCase } from '../../application/use-cases/daily-log/generate-staj-defteri.use-case';
import { IDailyLogRepository } from '../../application/ports/daily-log.repository.port';
import { IInternshipRepository } from '../../application/ports/internship.repository.port';
import { IUserRepository } from '../../application/ports/user.repository.port';
import { ICompanyRepository } from '../../application/ports/company.repository.port';
import { IDepartmentRepository } from '../../application/ports/department.repository.port';
import { IEmployerEvaluationRepository } from '../../application/ports/employer-evaluation.repository.port';
import { IPdfCompiler } from '../../application/ports/pdf-compiler.port';
import { IConfigProvider } from '../../application/ports/config-provider.port';
import { IQrCodeGenerator } from '../../application/ports/qr-code-generator.port';
import { InternshipStatus } from '../../domain/enums/internship-status.enum';
import { StudentModule } from './student.module';
import { StudentPdfController } from './student-pdf.controller';
import { StudentPdfService } from './student-pdf.service';
import { StudentInternshipQueryService } from './student-internship-query.service';

describe('StudentModule logbook PDF wiring', () => {
  it('registers the student PDF controller with its service dependency', () => {
    const controllers = Reflect.getMetadata(MODULE_METADATA.CONTROLLERS, StudentModule) as
      unknown[];
    expect(controllers).toContain(StudentPdfController);
    expect(Reflect.getMetadata('design:paramtypes', StudentPdfController)).toEqual([
      StudentInternshipQueryService,
      StudentPdfService,
    ]);
  });

  it('loads the owned company name before generating an internship mandatory letter', async () => {
    const order: string[] = [];
    const queryService = {
      getCompanyNameForInternship: vi.fn(async () => {
        order.push('load-company-name');
        return 'Fixture Company';
      }),
    };
    const pdfService = {
      generateMandatoryLetter: vi.fn(async () => {
        order.push('generate-letter');
        return Buffer.from('fixture-pdf');
      }),
    };
    const controller = new StudentPdfController(
      queryService as unknown as StudentInternshipQueryService,
      pdfService as unknown as StudentPdfService,
    );
    const response = { setHeader: vi.fn(), send: vi.fn() };
    const request = { user: { id: 'student-fixture' } };

    await controller.getZorunluStajBelgesi(
      request as never,
      'internship-fixture',
      response as never,
    );

    expect(order).toEqual(['load-company-name', 'generate-letter']);
    expect(queryService.getCompanyNameForInternship).toHaveBeenCalledWith(
      'internship-fixture',
      'student-fixture',
    );
    expect(pdfService.generateMandatoryLetter).toHaveBeenCalledWith(
      'student-fixture',
      'Fixture Company',
    );
    expect(response.send).toHaveBeenCalledWith(Buffer.from('fixture-pdf'));
  });

  it('resolves the declared PDF provider with its ports and generates a document', async () => {
    const declared = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, StudentModule) as Provider[];
    const provider = declared.find((entry) =>
      entry === GenerateStajDefteriUseCase ||
      (typeof entry === 'object' && entry !== null && 'provide' in entry &&
        entry.provide === GenerateStajDefteriUseCase),
    );
    expect(provider).toBeDefined();

    const pdf = Buffer.from('fixture-pdf');
    const compiler = { compile: vi.fn().mockResolvedValue(pdf) };
    const module = await Test.createTestingModule({
      providers: [
        provider!,
        { provide: IDailyLogRepository, useValue: { findByInternship: vi.fn().mockResolvedValue([]) } },
        { provide: IInternshipRepository, useValue: { findById: vi.fn().mockResolvedValue({
          id: 'internship-fixture', studentId: 'student-fixture', companyId: 'company-fixture',
          departmentId: 'department-fixture', status: InternshipStatus.PENDING_EVALUATION,
          startDate: new Date('2020-01-06T00:00:00Z'), endDate: new Date('2020-01-10T00:00:00Z'),
          employerLogsApprovedAt: null,
        }) } },
        { provide: IUserRepository, useValue: { findById: vi.fn().mockResolvedValue({
          firstName: 'Fixture', lastName: 'Student', studentNumber: '12345', tcKimlik: '11111111110',
        }) } },
        { provide: ICompanyRepository, useValue: { findById: vi.fn().mockResolvedValue({ name: 'Fixture Company' }) } },
        { provide: IDepartmentRepository, useValue: { findById: vi.fn().mockResolvedValue({ name: 'Fixture Department' }) } },
        { provide: IEmployerEvaluationRepository, useValue: { findByInternship: vi.fn().mockResolvedValue(null) } },
        { provide: IPdfCompiler, useValue: compiler },
        { provide: IConfigProvider, useValue: { get: vi.fn().mockResolvedValue('https://fixture.test') } },
        { provide: IQrCodeGenerator, useValue: { generateBase64: vi.fn().mockResolvedValue('fixture-qr') } },
      ],
    }).compile();

    try {
      const useCase = module.get(GenerateStajDefteriUseCase);
      await expect(useCase.execute('internship-fixture', 'student-fixture', 'STUDENT')).resolves.toEqual(pdf);
      expect(compiler.compile).toHaveBeenCalledWith('staj_defteri.typ', expect.objectContaining({
        verificationUrl: 'https://fixture.test/verify/internship-fixture',
      }));
    } finally {
      await module.close();
    }
  });
});
