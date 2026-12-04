import { Injectable, Optional } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, In, IsNull, Repository } from 'typeorm';
import {
  IStudentApplicationDraftRepository,
  NewStudentApplicationDraftCompany,
  StudentApplicationDraftInternshipRecord,
} from '../../application/ports/student-application-draft-repository.port';
import { InternshipStatus } from '../../domain/enums/internship-status.enum';
import { CompanyEntity } from '../database/entities/company.entity';
import { DailyLogEntity } from '../database/entities/daily-log.entity';
import { DepartmentEntity } from '../database/entities/department.entity';
import { HolidayEntity } from '../database/entities/holiday.entity';
import { InternshipEntity } from '../database/entities/internship.entity';
import { UserEntity } from '../database/entities/user.entity';

@Injectable()
export class TypeOrmStudentApplicationDraftRepository extends IStudentApplicationDraftRepository {
  constructor(
    @InjectRepository(InternshipEntity) private readonly internships: Repository<InternshipEntity>,
    @InjectRepository(UserEntity) private readonly users: Repository<UserEntity>,
    @InjectRepository(CompanyEntity) private readonly companies: Repository<CompanyEntity>,
    @InjectRepository(HolidayEntity) private readonly holidays: Repository<HolidayEntity>,
    @InjectRepository(DailyLogEntity) private readonly dailyLogs: Repository<DailyLogEntity>,
    @InjectRepository(DepartmentEntity) private readonly departments: Repository<DepartmentEntity>,
    @Optional() private readonly dataSource?: DataSource,
  ) {
    super();
  }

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
    return this.internships.save(
      internship as InternshipEntity,
    ) as Promise<StudentApplicationDraftInternshipRecord>;
  }

  override async runLockedDraftCreation(
    studentId: string,
    activeStatuses: readonly InternshipStatus[],
    work: (
      checkActive: () => Promise<boolean>,
      persistDraft: (data: Omit<StudentApplicationDraftInternshipRecord, 'id'>) => Promise<string>,
    ) => Promise<string>,
  ): Promise<string> {
    if (!this.dataSource || typeof this.dataSource.transaction !== 'function') {
      return work(
        async () => Boolean(await this.findActiveInternship(studentId, activeStatuses)),
        async (data) => {
          const internship = this.createInternship(data);
          const saved = await this.saveInternship(internship);
          return saved.id;
        },
      );
    }

    return this.dataSource.transaction(async (manager) => {
      if (typeof manager.findOne === 'function') {
        await manager.findOne(UserEntity, {
          where: { id: studentId },
          lock: { mode: 'pessimistic_write' },
        });
      }
      return work(
        async () => {
          if (typeof manager.findOne !== 'function') {
            return Boolean(await this.findActiveInternship(studentId, activeStatuses));
          }
          const existing = await manager.findOne(InternshipEntity, {
            where: { studentId, status: In([...activeStatuses]) },
          });
          return Boolean(existing);
        },
        async (data) => {
          if (typeof manager.create !== 'function' || typeof manager.save !== 'function') {
            const internship = this.createInternship(data);
            const saved = await this.saveInternship(internship);
            return saved.id;
          }
          const entity = manager.create(InternshipEntity, {
            ...data,
            scope: data.scope ?? [],
          });
          const saved = await manager.save(InternshipEntity, entity);
          return saved.id;
        },
      );
    });
  }
}
