import { describe, expect, it, vi } from 'vitest';
import { InternshipStatus } from '../../domain/enums/internship-status.enum';
import { WorkingDaysCalculator } from '../../application/services/working-days.calculator';
import { IStudentApplicationDraftRepository } from '../../application/ports/student-application-draft-repository.port';
import { CreateDraftInternshipDto, NewCompanyDto, UpdateDraftInternshipDto } from './dto/student.dto';
import { StudentApplicationDraftService } from './student-application-draft.service';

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

function makeRepository() {
  const repository = {
    findActiveInternship: vi.fn().mockResolvedValue(null),
    findStudent: vi.fn().mockResolvedValue({ id: studentId, departmentId }),
    findInternship: vi.fn(),
    findCompanyByTaxNumber: vi.fn().mockResolvedValue(null),
    createCompany: vi.fn().mockReturnValue({ id: 'company-new' }),
    saveCompany: vi.fn().mockResolvedValue(undefined),
    findHolidays: vi.fn().mockResolvedValue([]),
    findDepartmentRules: vi.fn().mockResolvedValue({ minInternshipDays: 20, maxInternshipDays: 60 }),
    countDailyLogsOutsideDateRange: vi.fn().mockResolvedValue(0),
    createInternship: vi.fn((data) => ({ id: 'internship-new', ...data })),
    saveInternship: vi.fn(async (internship) => internship),
  };
  return repository as unknown as IStudentApplicationDraftRepository & typeof repository;
}

describe('StudentApplicationDraftService', () => {
  it('reuses a company with the same tax number without saving a duplicate', async () => {
    const repository = makeRepository();
    repository.findCompanyByTaxNumber.mockResolvedValue({ id: 'company-existing' });
    const service = new StudentApplicationDraftService(repository, new WorkingDaysCalculator());

    await expect(service.createDraft(studentId, { newCompany: companyInput })).resolves.toBe(
      'internship-new',
    );

    expect(repository.createCompany).not.toHaveBeenCalled();
    expect(repository.saveCompany).not.toHaveBeenCalled();
    expect(repository.createInternship).toHaveBeenCalledWith(
      expect.objectContaining({ companyId: 'company-existing' }),
    );
  });

  it('creates a company from a new-company draft with the existing normalized fields', async () => {
    const repository = makeRepository();
    const service = new StudentApplicationDraftService(repository, new WorkingDaysCalculator());
    const dto: CreateDraftInternshipDto = {
      newCompany: companyInput,
      startDate: '2030-01-01',
      endDate: '2030-02-10',
    };

    await expect(service.createDraft(studentId, dto)).resolves.toBe('internship-new');

    expect(repository.findCompanyByTaxNumber).toHaveBeenCalledWith(companyInput.taxNumber);
    expect(repository.createCompany).toHaveBeenCalledWith(expectedCompany);
    expect(repository.saveCompany).toHaveBeenCalledWith({ id: 'company-new' });
    expect(repository.saveCompany.mock.invocationCallOrder[0]).toBeLessThan(
      repository.createInternship.mock.invocationCallOrder[0],
    );
    expect(repository.createInternship).toHaveBeenCalledWith(
      expect.objectContaining({ companyId: 'company-new', status: InternshipStatus.DRAFT }),
    );
  });

  it('uses the same new-company mapping when updating a draft', async () => {
    const repository = makeRepository();
    const internship = {
      id: 'internship-existing',
      departmentId,
      studentId,
      companyId: 'company-old',
      status: InternshipStatus.DRAFT,
      startDate: new Date('2030-01-01T00:00:00.000Z'),
      endDate: new Date('2030-02-10T00:00:00.000Z'),
      isRemote: false,
      isPaidInternship: true,
      scope: [],
      scopeOtherNote: null,
      supervisor: null,
      locked: false,
    };
    repository.findInternship = vi.fn().mockResolvedValue(internship);
    const service = new StudentApplicationDraftService(repository, new WorkingDaysCalculator());
    const dto: UpdateDraftInternshipDto = { newCompany: companyInput };

    await expect(service.updateDraft(internship.id, studentId, dto)).resolves.toBe(internship.id);

    expect(repository.createCompany).toHaveBeenCalledWith(expectedCompany);
    expect(repository.saveCompany).toHaveBeenCalledWith({ id: 'company-new' });
    expect(repository.saveCompany.mock.invocationCallOrder[0]).toBeLessThan(
      repository.saveInternship.mock.invocationCallOrder[0],
    );
    expect(internship.companyId).toBe('company-new');
  });

  it('validates explicit create dates using department holidays and the current rule limits', async () => {
    const repository = makeRepository();
    const holidayDate = '2030-01-02';
    repository.findHolidays.mockResolvedValue([{ holidayDate }] as never);
    const workingDaysCalc = {
      calculate: vi.fn().mockReturnValue({ workingDays: [], workingDaysCount: 24 }),
      validateWorkingDays: vi.fn(),
    } as unknown as WorkingDaysCalculator;
    const service = new StudentApplicationDraftService(repository, workingDaysCalc);
    const start = new Date('2030-01-01');
    const end = new Date('2030-02-10');

    await expect(
      service.createDraft(studentId, {
        companyId: 'company-1',
        startDate: '2030-01-01',
        endDate: '2030-02-10',
      }),
    ).resolves.toBe('internship-new');

    expect(repository.findHolidays).toHaveBeenCalledWith(departmentId);
    expect(workingDaysCalc.calculate).toHaveBeenCalledWith(start, end, [holidayDate]);
    expect(repository.findDepartmentRules).toHaveBeenCalledWith(departmentId);
    expect(workingDaysCalc.validateWorkingDays).toHaveBeenCalledWith(24, 20, 60);
    expect(repository.findHolidays.mock.invocationCallOrder[0]).toBeLessThan(
      workingDaysCalc.calculate.mock.invocationCallOrder[0],
    );
    expect(workingDaysCalc.calculate.mock.invocationCallOrder[0]).toBeLessThan(
      repository.findDepartmentRules.mock.invocationCallOrder[0],
    );
    expect(repository.findDepartmentRules.mock.invocationCallOrder[0]).toBeLessThan(
      workingDaysCalc.validateWorkingDays.mock.invocationCallOrder[0],
    );
    expect(workingDaysCalc.validateWorkingDays.mock.invocationCallOrder[0]).toBeLessThan(
      repository.createInternship.mock.invocationCallOrder[0],
    );
  });

  it('validates updated dates before checking daily logs and saving the draft', async () => {
    const repository = makeRepository();
    const holidayDate = '2030-01-02';
    repository.findHolidays.mockResolvedValue([{ holidayDate }] as never);
    const internship = {
      id: 'internship-existing',
      departmentId,
      studentId,
      status: InternshipStatus.DRAFT,
      startDate: new Date('2030-01-01T00:00:00.000Z'),
      endDate: new Date('2030-02-10T00:00:00.000Z'),
    };
    repository.findInternship = vi.fn().mockResolvedValue(internship);
    const workingDaysCalc = {
      calculate: vi.fn().mockReturnValue({ workingDays: [], workingDaysCount: 24 }),
      validateWorkingDays: vi.fn(),
    } as unknown as WorkingDaysCalculator;
    const service = new StudentApplicationDraftService(repository, workingDaysCalc);
    const start = new Date('2030-01-05');
    const end = new Date('2030-02-15');

    await expect(
      service.updateDraft(internship.id, studentId, {
        startDate: '2030-01-05',
        endDate: '2030-02-15',
      }),
    ).resolves.toBe(internship.id);

    expect(repository.findHolidays).toHaveBeenCalledWith(departmentId);
    expect(workingDaysCalc.calculate).toHaveBeenCalledWith(start, end, [holidayDate]);
    expect(repository.findDepartmentRules).toHaveBeenCalledWith(departmentId);
    expect(workingDaysCalc.validateWorkingDays).toHaveBeenCalledWith(24, 20, 60);
    expect(repository.countDailyLogsOutsideDateRange).toHaveBeenCalledWith(internship.id, start, end);
    expect(workingDaysCalc.validateWorkingDays.mock.invocationCallOrder[0]).toBeLessThan(
      repository.countDailyLogsOutsideDateRange.mock.invocationCallOrder[0],
    );
    expect(repository.countDailyLogsOutsideDateRange.mock.invocationCallOrder[0]).toBeLessThan(
      repository.saveInternship.mock.invocationCallOrder[0],
    );
    expect(internship.startDate).toEqual(start);
    expect(internship.endDate).toEqual(end);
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
    const repository = makeRepository();
    const service = new StudentApplicationDraftService(repository, new WorkingDaysCalculator());

    await expect(execute(service)).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      message: 'Bitiş tarihi başlangıç tarihinden sonra olmalıdır',
      statusCode: 400,
    });

    expect(repository.findHolidays).not.toHaveBeenCalled();
    expect(repository.createInternship).not.toHaveBeenCalled();
    expect(repository.saveInternship).not.toHaveBeenCalled();
  });

  it('rejects reversed updated dates before checking logs or saving', async () => {
    const repository = makeRepository();
    const internship = {
      id: 'internship-existing',
      departmentId,
      studentId,
      status: InternshipStatus.DRAFT,
      startDate: new Date('2030-01-01T00:00:00.000Z'),
      endDate: new Date('2030-02-10T00:00:00.000Z'),
    };
    repository.findInternship = vi.fn().mockResolvedValue(internship);
    const service = new StudentApplicationDraftService(repository, new WorkingDaysCalculator());

    await expect(
      service.updateDraft(internship.id, studentId, { startDate: '2030-03-01' }),
    ).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      message: 'Bitiş tarihi başlangıç tarihinden sonra olmalıdır',
      statusCode: 400,
    });

    expect(repository.findHolidays).not.toHaveBeenCalled();
    expect(repository.countDailyLogsOutsideDateRange).not.toHaveBeenCalled();
    expect(repository.saveInternship).not.toHaveBeenCalled();
  });

  it('returns a revision-requested draft to DRAFT when the existing edit succeeds', async () => {
    const repository = makeRepository();
    const internship = {
      id: 'internship-revision',
      departmentId,
      studentId,
      status: InternshipStatus.REVISION_REQUESTED,
      scope: [],
      scopeOtherNote: null,
    };
    repository.findInternship = vi.fn().mockResolvedValue(internship);
    const service = new StudentApplicationDraftService(repository, new WorkingDaysCalculator());

    await expect(
      service.updateDraft(internship.id, studentId, { scope: ['software'] }),
    ).resolves.toBe(internship.id);

    expect(internship.status).toBe(InternshipStatus.DRAFT);
    expect(internship.scope).toEqual(['software']);
    expect(repository.saveInternship).toHaveBeenCalledWith(internship);
  });

  it('preserves the existing draft when a date edit would exclude saved daily logs', async () => {
    const repository = makeRepository();
    const originalStart = new Date('2030-01-01T00:00:00.000Z');
    const originalEnd = new Date('2030-02-10T00:00:00.000Z');
    const internship = {
      id: 'internship-with-logs',
      departmentId,
      studentId,
      status: InternshipStatus.DRAFT,
      startDate: originalStart,
      endDate: originalEnd,
    };
    repository.findInternship = vi.fn().mockResolvedValue(internship);
    repository.countDailyLogsOutsideDateRange.mockResolvedValue(2);
    const service = new StudentApplicationDraftService(repository, new WorkingDaysCalculator());

    await expect(
      service.updateDraft(internship.id, studentId, { endDate: '2030-01-31' }),
    ).rejects.toMatchObject({ code: 'VALIDATION_ERROR', statusCode: 400 });

    expect(internship.startDate).toBe(originalStart);
    expect(internship.endDate).toBe(originalEnd);
    expect(repository.countDailyLogsOutsideDateRange).toHaveBeenCalledWith(
      internship.id,
      originalStart,
      new Date('2030-01-31'),
    );
    expect(repository.saveInternship).not.toHaveBeenCalled();
  });
});
