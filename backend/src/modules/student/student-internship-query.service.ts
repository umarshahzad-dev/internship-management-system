import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { IDateProvider } from '../../application/ports/date-provider.port';
import { WorkingDaysCalculator } from '../../application/services/working-days.calculator';
import { DomainException } from '../../common/exceptions/domain.exception';
import { EmployerTokenType } from '../../domain/enums/employer-token-type.enum';
import { InternshipStatus } from '../../domain/enums/internship-status.enum';
import { ApplicationDocumentEntity } from '../../infrastructure/database/entities/application-document.entity';
import { EmployerEvaluationEntity } from '../../infrastructure/database/entities/employer-evaluation.entity';
import { EmployerTokenEntity } from '../../infrastructure/database/entities/employer-token.entity';
import { HolidayEntity } from '../../infrastructure/database/entities/holiday.entity';
import { InternshipEntity } from '../../infrastructure/database/entities/internship.entity';
import { InternshipStatusHistoryEntity } from '../../infrastructure/database/entities/internship-status-history.entity';
import { getHolidayWhere } from './student-holiday-scope';

@Injectable()
export class StudentInternshipQueryService {
  constructor(
    @InjectRepository(InternshipEntity)
    private readonly internshipRepo: Repository<InternshipEntity>,
    @InjectRepository(HolidayEntity)
    private readonly holidayRepo: Repository<HolidayEntity>,
    @InjectRepository(ApplicationDocumentEntity)
    private readonly appDocRepo: Repository<ApplicationDocumentEntity>,
    @InjectRepository(InternshipStatusHistoryEntity)
    private readonly historyRepo: Repository<InternshipStatusHistoryEntity>,
    @InjectRepository(EmployerEvaluationEntity)
    private readonly evaluationRepo: Repository<EmployerEvaluationEntity>,
    @InjectRepository(EmployerTokenEntity)
    private readonly tokenRepo: Repository<EmployerTokenEntity>,
    private readonly workingDaysCalc: WorkingDaysCalculator,
    private readonly dateProvider: IDateProvider,
  ) {}

  async getCompanyNameForInternship(internshipId: string, studentId: string): Promise<string | undefined> {
    const internship = await this.internshipRepo.findOne({
      where: { id: internshipId },
      relations: { company: true },
    });
    if (!internship) throw new DomainException('NOT_FOUND', 'Staj bulunamadı', 404);
    if (internship.studentId !== studentId) {
      throw new DomainException('FORBIDDEN', 'Erişim reddedildi', 403);
    }
    return internship.company?.name;
  }

  async listInternships(studentId: string, page = 1, limit = 20) {
    const take = Math.min(Math.max(Number(limit) || 20, 1), 100);
    const skip = (Math.max(Number(page) || 1, 1) - 1) * take;

    const [items, total] = await this.internshipRepo.findAndCount({
      where: { studentId },
      relations: { company: true },
      order: { createdAt: 'DESC' },
      skip,
      take,
    });

    return {
      data: items.map((item) => ({
        id: item.id,
        status: item.status,
        companyName: item.company?.name || 'Belirtilmedi',
        companyIsVerified: Boolean(item.company?.isVerified),
        startDate: new Date(item.startDate).toISOString().slice(0, 10),
        endDate: new Date(item.endDate).toISOString().slice(0, 10),
        isRemote: item.isRemote,
        createdAt: item.createdAt,
      })),
      meta: {
        total,
        page: Number(page) || 1,
        limit: take,
        totalPages: Math.ceil(total / take) || 1,
      },
    };
  }

  async getInternshipDetail(internshipId: string, studentId: string) {
    const internship = await this.internshipRepo.findOne({
      where: { id: internshipId },
      relations: { company: true, student: true, department: true },
    });

    if (!internship) {
      throw new DomainException('NOT_FOUND', 'Staj kaydı bulunamadı', 404);
    }
    if (internship.studentId !== studentId) {
      throw new DomainException('FORBIDDEN', 'Bu staj kaydına erişim izniniz yok', 403);
    }

    const holidays = await this.holidayRepo.find({
      where: getHolidayWhere(internship.departmentId),
    });
    const holidayDates = holidays.map((h) => h.holidayDate);

    let workingDaysCount = 0;
    let hasInvalidDates = false;
    const start = new Date(internship.startDate);
    const end = new Date(internship.endDate);

    if (start > end) {
      hasInvalidDates = true;
    } else {
      try {
        const workingDays = this.workingDaysCalc.calculate(start, end, holidayDates);
        workingDaysCount = workingDays.workingDaysCount;
      } catch {
        hasInvalidDates = true;
      }
    }

    const documents = await this.appDocRepo.find({
      where: { internshipId },
      relations: { documentType: true },
      order: { uploadedAt: 'DESC' },
    });

    const statusHistory = await this.historyRepo.find({
      where: { internshipId },
      order: { changedAt: 'ASC' },
    });

    const evaluation = await this.evaluationRepo.findOne({
      where: { internshipId },
    });

    const latestToken = await this.tokenRepo.findOne({
      where: { internshipId, tokenType: EmployerTokenType.EVALUATION },
      order: { createdAt: 'DESC' },
    });

    const now = this.dateProvider.now();
    let employerEvaluationStatus: 'PENDING' | 'SUBMITTED' | 'EXPIRED' | null = null;
    if (latestToken) {
      if (latestToken.isUsed || evaluation) {
        employerEvaluationStatus = 'SUBMITTED';
      } else if (new Date(latestToken.expiresAt) < now) {
        employerEvaluationStatus = 'EXPIRED';
      } else {
        employerEvaluationStatus = 'PENDING';
      }
    }

    return {
      id: internship.id,
      status: internship.status,
      startDate: new Date(internship.startDate).toISOString().slice(0, 10),
      endDate: new Date(internship.endDate).toISOString().slice(0, 10),
      totalWorkingDays: workingDaysCount,
      hasInvalidDates,
      isRemote: internship.isRemote,
      isPaidInternship: internship.isPaidInternship !== false,
      scope: internship.scope || [],
      scopeOtherNote: internship.scopeOtherNote,
      academicNote: internship.academicNote,
      company: {
        id: internship.company?.id,
        name: internship.company?.name,
        taxNumber: internship.company?.taxNumber,
        sgkNumber: internship.company?.sgkNumber,
        city: internship.company?.city,
        address: internship.company?.address,
        industry: internship.company?.industry,
        contactEmail: internship.company?.contactEmail,
        contactPhone: internship.company?.contactPhone,
        isVerified: Boolean(internship.company?.isVerified),
      },
      supervisor: internship.supervisor,
      documents: documents.map((doc) => ({
        id: doc.id,
        documentTypeId: doc.documentTypeId,
        documentTypeName: doc.documentType?.name || 'Belge',
        originalFilename: doc.originalFilename,
        filePath: doc.filePath,
        status: doc.status,
        rejectionReason: doc.rejectionReason,
        versionNumber: doc.versionNumber,
        uploadedAt: doc.uploadedAt,
      })),
      statusHistory: statusHistory.map((h) => ({
        id: h.id,
        fromStatus: h.fromStatus,
        toStatus: h.toStatus,
        reason: h.reason,
        changedAt: h.changedAt,
      })),
      evaluation: evaluation
        ? {
            employerName: evaluation.employerName,
            submittedAt: evaluation.submittedAt,
            grades: evaluation.grades,
            comments: evaluation.comments,
            academicOutcome:
              internship.status === InternshipStatus.COMPLETED
                ? 'PASS'
                : internship.status === InternshipStatus.REJECTED
                  ? 'FAIL'
                  : null,
          }
        : null,
      employerEvaluationStatus,
      employerTokenExpiresAt: latestToken ? latestToken.expiresAt.toISOString() : null,
      availablePdfs: {
        basvuruFormu: internship.status !== InternshipStatus.DRAFT,
        zorunluStajBelgesi: true,
        stajDefteri: [
          InternshipStatus.PENDING_EVALUATION,
          InternshipStatus.EVALUATION,
          InternshipStatus.GRADED,
          InternshipStatus.COMPLETED,
        ].includes(internship.status),
        sicilFisi: Boolean(evaluation),
      },
      createdAt: internship.createdAt,
    };
  }
}
