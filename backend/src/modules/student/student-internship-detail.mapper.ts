import { InternshipStatus } from '../../domain/enums/internship-status.enum';
import type {
  StudentInternshipDetailRecord,
  StudentInternshipDocumentRecord,
  StudentInternshipEvaluationRecord,
  StudentInternshipHistoryRecord,
  StudentInternshipListRecord,
  StudentInternshipTokenRecord,
} from '../../application/ports/student-internship-query-repository.port';

export function mapStudentInternshipListItem(internship: StudentInternshipListRecord) {
  return {
    id: internship.id,
    status: internship.status,
    companyName: internship.company?.name || 'Belirtilmedi',
    companyIsVerified: Boolean(internship.company?.isVerified),
    startDate: new Date(internship.startDate).toISOString().slice(0, 10),
    endDate: new Date(internship.endDate).toISOString().slice(0, 10),
    isRemote: internship.isRemote,
    createdAt: internship.createdAt,
  };
}

export function mapStudentInternshipDetail(
  internship: StudentInternshipDetailRecord,
  workingDaysCount: number,
  hasInvalidDates: boolean,
  documents: StudentInternshipDocumentRecord[],
  statusHistory: StudentInternshipHistoryRecord[],
  evaluation: StudentInternshipEvaluationRecord | null,
  employerEvaluationStatus: 'PENDING' | 'SUBMITTED' | 'EXPIRED' | null,
  latestToken: StudentInternshipTokenRecord | null,
  sgkStatus: string | null = null,
) {
  const latestHistory =
    statusHistory.length > 0 ? statusHistory[statusHistory.length - 1] : null;
  const isLogbookRevision =
    internship.status === InternshipStatus.ONGOING &&
    Boolean(
      latestHistory &&
        latestHistory.toStatus === InternshipStatus.ONGOING &&
        (latestHistory.fromStatus === InternshipStatus.PENDING_EVALUATION ||
          latestHistory.fromStatus === InternshipStatus.EVALUATION),
    );
  const logbookRevisionReason = isLogbookRevision
    ? latestHistory?.reason ?? internship.academicNote ?? null
    : null;

  return {
    id: internship.id,
    status: internship.status,
    sgkStatus,
    startDate: new Date(internship.startDate).toISOString().slice(0, 10),
    endDate: new Date(internship.endDate).toISOString().slice(0, 10),
    totalWorkingDays: workingDaysCount,
    hasInvalidDates,
    isRemote: internship.isRemote,
    isPaidInternship: internship.isPaidInternship !== false,
    scope: internship.scope || [],
    scopeOtherNote: internship.scopeOtherNote,
    academicNote: internship.academicNote,
    isLogbookRevision,
    logbookRevisionReason,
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
    statusHistory: statusHistory.map((history) => ({
      id: history.id,
      fromStatus: history.fromStatus,
      toStatus: history.toStatus,
      reason: history.reason,
      changedAt: history.changedAt,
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
