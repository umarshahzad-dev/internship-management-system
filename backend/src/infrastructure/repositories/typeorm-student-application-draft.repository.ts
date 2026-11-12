import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, IsNull, Repository } from 'typeorm';
import { IStudentApplicationDraftRepository, NewStudentApplicationDraftCompany, StudentApplicationDraftInternshipRecord } from '../../application/ports/student-application-draft-repository.port';
import { InternshipStatus } from '../../domain/enums/internship-status.enum';
import { CompanyEntity } from '../database/entities/company.entity';
import { DailyLogEntity } from '../database/entities/daily-log.entity';
import { DepartmentEntity } from '../database/entities/department.entity';
import { HolidayEntity } from '../database/entities/holiday.entity';
import { InternshipEntity } from '../database/entities/internship.entity';
import { UserEntity } from '../database/entities/user.entity';

@Injectable()
export class TypeOrmStudentApplicationDraftRepository implements IStudentApplicationDraftRepository {
  constructor(
    @InjectRepository(InternshipEntity) private readonly internships: Repository<InternshipEntity>,
    @InjectRepository(UserEntity) private readonly users: Repository<UserEntity>,
    @InjectRepository(CompanyEntity) private readonly companies: Repository<CompanyEntity>,
    @InjectRepository(HolidayEntity) private readonly holidays: Repository<HolidayEntity>,
    @InjectRepository(DailyLogEntity) private readonly dailyLogs: Repository<DailyLogEntity>,
    @InjectRepository(DepartmentEntity) private readonly departments: Repository<DepartmentEntity>,
  ) {}

  findActiveInternship(studentId: string, statuses: readonly InternshipStatus[]) {
    return this.internships.findOne({ where: { studentId, status: In([...statuses]) } });
  }

  findStudent(id: string) {
    return this.users.findOne({ where: { id } });
  }

  findInternship(id: string) {
    return this.internships.findOne({ where: { id } });
  }

  findCompanyByTaxNumber(taxNumber: string) {
    return this.companies.findOne({ where: { taxNumber } });
  }

  createCompany(data: NewStudentApplicationDraftCompany) {
    return this.companies.create(data);
  }

  saveCompany(company: { id: string }) {
    return this.companies.save(company as CompanyEntity);
  }

  findHolidays(departmentId: string) {
    return this.holidays.find({
      where: [{ departmentId }, { departmentId: IsNull() }],
    });
  }

  findDepartmentRules(departmentId: string) {
    return this.departments.findOne({ where: { id: departmentId } });
  }

  countDailyLogsOutsideDateRange(internshipId: string, start: Date, end: Date) {
    return this.dailyLogs
      .createQueryBuilder('log')
      .where('log.internshipId = :internshipId', { internshipId })
      .andWhere('(log.logDate < :start OR log.logDate > :end)', { start, end })
      .getCount();
  }

  createInternship(data: Omit<StudentApplicationDraftInternshipRecord, 'id'>) {
    return this.internships.create(data) as StudentApplicationDraftInternshipRecord;
  }

  saveInternship(internship: StudentApplicationDraftInternshipRecord) {
    return this.internships.save(internship as InternshipEntity) as Promise<StudentApplicationDraftInternshipRecord>;
  }
}
