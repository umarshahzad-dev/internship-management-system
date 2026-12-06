import { describe, expect, it, vi } from 'vitest';
import { IStudentApplicationDraftRepository } from '../../application/ports/student-application-draft-repository.port';
import { IUnitOfWork, IUnitOfWorkContext } from '../../application/ports/unit-of-work.port';
import { WorkingDaysCalculator } from '../../application/services/working-days.calculator';
import { CreateDraftInternshipUseCase } from '../../application/use-cases/internship/create-draft-internship.use-case';
import { UpdateDraftInternshipUseCase } from '../../application/use-cases/internship/update-draft-internship.use-case';
import { Internship } from '../../domain/entities/internship.entity';
import { InternshipStatus } from '../../domain/enums/internship-status.enum';
import { CreateDraftInternshipDto, NewCompanyDto, UpdateDraftInternshipDto } from './dto/student.dto';
import { StudentApplicationDraftService } from './student-application-draft.service';

const now = new Date('2026-08-01T10:00:00.000Z');
const studentId = 'student-1';
const departmentId = 'department-1';
const companyInput: NewCompanyDto = {
  name: 'Example Company',
  taxNumber: '1234567890',
  sgkNumber: '',
  city: 'Konya',
  address: 'Example address',
  industry: 'Software',
  phone: '',
  website: '',
  contactEmail: 'contact@example.test',
};
const expectedCompany = {
  name: companyInput.name,
  taxNumber: companyInput.taxNumber,
  sgkNumber: null,
  city: companyInput.city,
  address: companyInput.address,
  industry: companyInput.industry,
  contactPhone: null,
  contactEmail: companyInput.contactEmail,
  website: null,
  isVerified: false,
  createdByStudentId: studentId,
};

function makeFixture(options: {
  existingInternship?: Internship | null;
  activeInternships?: Internship[];
  holidayDates?: Date[];
  outsideLogs?: number;
  workingDaysCalc?: WorkingDaysCalculator;
} = {}) {
  const repository = {
    findStudent: vi.fn().mockResolvedValue({ id: studentId, departmentId }),
    findCompanyByTaxNumber: vi.fn().mockResolvedValue(null),
    createCompany: vi.fn().mockReturnValue({ id: 'company-new' }),
    saveCompany: vi.fn().mockResolvedValue(undefined),
  };
  const uowContext = {
    users: { lockById: vi.fn().mockResolvedValue(undefined) },
    internships: {
      findActiveByStudent: vi.fn().mockResolvedValue(options.activeInternships ?? []),
      create: vi.fn(async (internship: Internship) => internship),
    },
    holidays: {
      findDatesByDepartment: vi.fn().mockResolvedValue(options.holidayDates ?? []),
    },
    departments: {
      findRulesById: vi.fn().mockResolvedValue({ minInternshipDays: 20, maxInternshipDays: 60 }),
    },
    dailyLogs: {
      countOutsideDateRange: vi.fn().mockResolvedValue(options.outsideLogs ?? 0),
    },
  };
  const unitOfWork: IUnitOfWork = {
    runInTransaction: vi.fn(async (work) => work(uowContext as unknown as IUnitOfWorkContext)),
  };
  const internshipRepository = {
    findById: vi.fn().mockResolvedValue(options.existingInternship ?? null),
    update: vi.fn(async (internship: Internship) => internship),
  };
  const dateProvider = { now: vi.fn().mockReturnValue(now) };
  const calc = options.workingDaysCalc ?? new WorkingDaysCalculator();
  const createDraftUseCase = new CreateDraftInternshipUseCase(unitOfWork, dateProvider as never, calc);
  const updateDraftUseCase = new UpdateDraftInternshipUseCase(
    internshipRepository as never,
    dateProvider as never,
    unitOfWork,
    calc,
  );
  const service = new StudentApplicationDraftService(
    repository as unknown as IStudentApplicationDraftRepository,
    createDraftUseCase,
    updateDraftUseCase,
    dateProvider as never,
  );
  return { service, repository, uowContext, internshipRepository, dateProvider };
}

function makeDraftEntity(status = InternshipStatus.DRAFT): Internship {
  return new Internship(
    'internship-existing',
    departmentId,
    studentId,
    'company-old',
    status,
    new Date('2030-01-01T00:00:00.000Z'),
    new Date('2030-02-10T00:00:00.000Z'),
    {},
    false,
    null,
    null,
    now,
    now,
  );
}

describe('StudentApplicationDraftService (Canonical Draft Use Case Delegation)', () => {
  it('reuses a company with the same tax number without saving a duplicate', async () => {
    const { service, repository, uowContext } = makeFixture();
    repository.findCompanyByTaxNumber.mockResolvedValue({ id: 'company-existing' });

    const createdId = await service.createDraft(studentId, { newCompany: companyInput });

    expect(createdId).toMatch(/^[0-9a-f-]{36}$/i);
    expect(repository.createCompany).not.toHaveBeenCalled();
    expect(repository.saveCompany).not.toHaveBeenCalled();
    expect(uowContext.internships.create).toHaveBeenCalledWith(
      expect.objectContaining({ companyId: 'company-existing', status: InternshipStatus.DRAFT }),
    );
  });

  it('creates a company from a new-company draft with the existing normalized fields', async () => {
    const { service, repository, uowContext } = makeFixture();
    const dto: CreateDraftInternshipDto = {
      newCompany: companyInput,
      startDate: '2030-01-01',
      endDate: '2030-02-10',
    };

    const createdId = await service.createDraft(studentId, dto);

    expect(createdId).toMatch(/^[0-9a-f-]{36}$/i);
    expect(repository.findCompanyByTaxNumber).toHaveBeenCalledWith(companyInput.taxNumber);
    expect(repository.createCompany).toHaveBeenCalledWith(expectedCompany);
    expect(repository.saveCompany).toHaveBeenCalledWith({ id: 'company-new' });
    expect(repository.saveCompany.mock.invocationCallOrder[0]).toBeLessThan(
      uowContext.internships.create.mock.invocationCallOrder[0],
    );
    expect(uowContext.internships.create).toHaveBeenCalledWith(
      expect.objectContaining({ companyId: 'company-new', status: InternshipStatus.DRAFT }),
    );
  });

  it('uses the same new-company mapping when updating a draft', async () => {
    const existing = makeDraftEntity();
    const { service, repository, internshipRepository } = makeFixture({ existingInternship: existing });
    const dto: UpdateDraftInternshipDto = { newCompany: companyInput };

    await expect(service.updateDraft(existing.id, studentId, dto)).resolves.toBe(existing.id);

    expect(repository.createCompany).toHaveBeenCalledWith(expectedCompany);
    expect(repository.saveCompany).toHaveBeenCalledWith({ id: 'company-new' });
    expect(internshipRepository.update).toHaveBeenCalledWith(
      expect.objectContaining({ companyId: 'company-new' }),
    );
  });

  it('validates explicit create dates using department holidays and rule limits via canonical use case', async () => {
    const holidayDate = new Date('2030-01-02T00:00:00.000Z');
    const workingDaysCalc = {
      calculate: vi.fn().mockReturnValue({ workingDays: [], workingDaysCount: 24 }),
      validateWorkingDays: vi.fn(),
    } as unknown as WorkingDaysCalculator;
    const { service, uowContext } = makeFixture({
      holidayDates: [holidayDate],
      workingDaysCalc,
    });
    const start = new Date('2030-01-01');
    const end = new Date('2030-02-10');

    await service.createDraft(studentId, {
      companyId: 'company-1',
      startDate: '2030-01-01',
      endDate: '2030-02-10',
    });

    expect(uowContext.holidays.findDatesByDepartment).toHaveBeenCalledWith(departmentId);
    expect(workingDaysCalc.calculate).toHaveBeenCalledWith(start, end, [holidayDate]);
    expect(uowContext.departments.findRulesById).toHaveBeenCalledWith(departmentId);
    expect(workingDaysCalc.validateWorkingDays).toHaveBeenCalledWith(24, 20, 60);
  });

  it('validates updated dates before checking daily logs and saving the draft', async () => {
    const holidayDate = new Date('2030-01-02T00:00:00.000Z');
    const workingDaysCalc = {
      calculate: vi.fn().mockReturnValue({ workingDays: [], workingDaysCount: 24 }),
      validateWorkingDays: vi.fn(),
    } as unknown as WorkingDaysCalculator;
    const existing = makeDraftEntity();
    const { service, uowContext, internshipRepository } = makeFixture({
      existingInternship: existing,
      holidayDates: [holidayDate],
      workingDaysCalc,
    });
    const start = new Date('2030-01-05');
    const end = new Date('2030-02-15');

    await expect(
      service.updateDraft(existing.id, studentId, {
        startDate: '2030-01-05',
        endDate: '2030-02-15',
      }),
    ).resolves.toBe(existing.id);

    expect(uowContext.holidays.findDatesByDepartment).toHaveBeenCalledWith(departmentId);
    expect(workingDaysCalc.calculate).toHaveBeenCalledWith(start, end, [holidayDate]);
    expect(workingDaysCalc.validateWorkingDays).toHaveBeenCalledWith(24, 20, 60);
    expect(uowContext.dailyLogs.countOutsideDateRange).toHaveBeenCalledWith(existing.id, start, end);
    expect(internshipRepository.update).toHaveBeenCalledWith(
      expect.objectContaining({ startDate: start, endDate: end }),
    );
  });

  it.each([
    {
      name: 'explicit create dates',
      execute: (service: StudentApplicationDraftService) =>
        service.createDraft(studentId, {
          companyId: 'company-1',
          startDate: '2030-02-10',
          endDate: '2030-01-01',
        }),
    },
    {
      name: 'equal explicit create dates',
      execute: (service: StudentApplicationDraftService) =>
        service.createDraft(studentId, {
          companyId: 'company-1',
          startDate: '2030-01-01',
          endDate: '2030-01-01',
        }),
    },
    {
      name: 'defaulted create dates',
      execute: (service: StudentApplicationDraftService) =>
        service.createDraft(studentId, {
          companyId: 'company-1',
          startDate: '9999-01-01',
        }),
    },
  ])('rejects invalid $name date ordering before validating or saving', async ({ execute }) => {
    const { service, uowContext } = makeFixture();

    await expect(execute(service)).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      message: 'Bitiş tarihi başlangıç tarihinden sonra olmalıdır',
    });

    expect(uowContext.holidays.findDatesByDepartment).not.toHaveBeenCalled();
    expect(uowContext.internships.create).not.toHaveBeenCalled();
  });

  it('rejects reversed updated dates before checking logs or saving', async () => {
    const existing = makeDraftEntity();
    const { service, uowContext, internshipRepository } = makeFixture({ existingInternship: existing });

    await expect(
      service.updateDraft(existing.id, studentId, { startDate: '2030-03-01' }),
    ).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      message: 'Bitiş tarihi başlangıç tarihinden sonra olmalıdır',
    });

    expect(uowContext.holidays.findDatesByDepartment).not.toHaveBeenCalled();
    expect(uowContext.dailyLogs.countOutsideDateRange).not.toHaveBeenCalled();
    expect(internshipRepository.update).not.toHaveBeenCalled();
  });

  it('returns a revision-requested draft to DRAFT when edited', async () => {
    const existing = makeDraftEntity(InternshipStatus.REVISION_REQUESTED);
    const { service, internshipRepository } = makeFixture({ existingInternship: existing });

    await expect(
      service.updateDraft(existing.id, studentId, { scope: ['software'] }),
    ).resolves.toBe(existing.id);

    expect(internshipRepository.update).toHaveBeenCalledWith(
      expect.objectContaining({
        status: InternshipStatus.DRAFT,
        scope: ['software'],
      }),
    );
  });

  it('preserves the existing draft when a date edit would exclude saved daily logs', async () => {
    const existing = makeDraftEntity();
    const { service, uowContext, internshipRepository } = makeFixture({
      existingInternship: existing,
      outsideLogs: 2,
    });

    await expect(
      service.updateDraft(existing.id, studentId, { endDate: '2030-01-31' }),
    ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });

    expect(uowContext.dailyLogs.countOutsideDateRange).toHaveBeenCalledWith(
      existing.id,
      existing.startDate,
      new Date('2030-01-31'),
    );
    expect(internshipRepository.update).not.toHaveBeenCalled();
  });
});
