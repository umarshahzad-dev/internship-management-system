import { BaselineSchema1759999999000 } from './1759999999000-BaselineSchema';
import { DropDepartmentIdFromAcademicCalendars1760000000000 } from './1760000000000-DropDepartmentIdFromAcademicCalendars';
import { AcademicPortalExtensions1760000000001 } from './1760000000001-AcademicPortalExtensions';
import { AddAcademicPerformanceIndexes1760000000002 } from './1760000000002-AddAcademicPerformanceIndexes';
import { AddStudentPortalSchema1760000000003 } from './1760000000003-AddStudentPortalSchema';
import { PostQASchemaFixes1760000000004 } from './1760000000004-PostQASchemaFixes';
import { AddSupervisorEmailAndDeptDays1760000000005 } from './1760000000005-AddSupervisorEmailAndDeptDays';
import { AddIsPaidInternshipToInternships1760000000006 } from './1760000000006-AddIsPaidInternshipToInternships';
import { AddTermIdToInternships1760000000007 } from './1760000000007-AddTermIdToInternships';
import { UnifyInternshipLifecycleAndEvaluation1760000000008 } from './1760000000008-UnifyInternshipLifecycleAndEvaluation';
import { HardenUsersEmailUniqueAndSgkBackfill1760000000009 } from './1760000000009-HardenUsersEmailUniqueAndSgkBackfill';
import { AddEvidenceBasedPaginationIndexes1760000000010 } from './1760000000010-AddEvidenceBasedPaginationIndexes';

export const DATABASE_MIGRATIONS = [
  BaselineSchema1759999999000,
  DropDepartmentIdFromAcademicCalendars1760000000000,
  AcademicPortalExtensions1760000000001,
  AddAcademicPerformanceIndexes1760000000002,
  AddStudentPortalSchema1760000000003,
  PostQASchemaFixes1760000000004,
  AddSupervisorEmailAndDeptDays1760000000005,
  AddIsPaidInternshipToInternships1760000000006,
  AddTermIdToInternships1760000000007,
  UnifyInternshipLifecycleAndEvaluation1760000000008,
  HardenUsersEmailUniqueAndSgkBackfill1760000000009,
  AddEvidenceBasedPaginationIndexes1760000000010,
];
