import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';
import { DepartmentEntity } from './department.entity';
import { UserEntity } from './user.entity';
import { CompanyEntity } from './company.entity';
import { AcademicCalendarEntity } from './academic-calendar.entity';
import { InternshipStatus } from '../../../domain/enums/internship-status.enum';
import type { GradingData } from '../../../domain/entities/internship.entity';

@Entity('internships')
@Index('idx_internships_status', ['status'])
@Index('idx_internships_department_id', ['departmentId'])
@Index('idx_internships_student_id', ['studentId'])
@Index('idx_internships_company_id', ['companyId'])
@Index('idx_internships_created_at', ['createdAt'])
@Index('idx_internships_student_created', ['studentId', 'createdAt'])
@Index('idx_internships_department_created_id', ['departmentId', 'createdAt', 'id'])
export class InternshipEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'department_id', type: 'uuid' })
  departmentId: string;

  @ManyToOne(() => DepartmentEntity, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'department_id' })
  department: DepartmentEntity;

  @Column({ name: 'student_id', type: 'uuid' })
  studentId: string;

  @ManyToOne(() => UserEntity, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'student_id' })
  student: UserEntity;

  @Column({ name: 'company_id', type: 'uuid' })
  companyId: string;

  @ManyToOne(() => CompanyEntity, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'company_id' })
  company: CompanyEntity;

  @Column({ name: 'term_id', type: 'uuid', nullable: true })
  termId: string | null;

  @ManyToOne(() => AcademicCalendarEntity, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'term_id' })
  term: AcademicCalendarEntity | null;

  @Column({
    type: 'enum',
    enum: InternshipStatus,
    default: InternshipStatus.DRAFT,
  })
  status: InternshipStatus;

  @Column({ name: 'start_date', type: 'date' })
  startDate: Date;

  @Column({ name: 'end_date', type: 'date' })
  endDate: Date;

  @Column({ name: 'is_remote', type: 'boolean', default: false })
  isRemote: boolean;

  @Column({ name: 'is_paid_internship', type: 'boolean', default: true })
  isPaidInternship: boolean;

  @Column({ type: 'text', array: true, nullable: true })
  scope: string[] | null;

  @Column({ name: 'scope_other_note', type: 'text', nullable: true })
  scopeOtherNote: string | null;

  @Column({ name: 'employer_token_status_cache', type: 'text', nullable: true })
  employerTokenStatusCache: string | null;

  @Column({ name: 'academic_note', type: 'text', nullable: true })
  academicNote: string | null;

  @Column({ type: 'jsonb', nullable: true })
  supervisor: {
    fullName: string;
    branch: string;
    title: string;
    email: string;
  } | null;

  @Column({ name: 'supervisor_email', type: 'varchar', length: 255, nullable: true })
  supervisorEmail: string | null;

  @Column({ name: 'grading_data', type: 'jsonb', default: {} })
  gradingData: GradingData;

  @Column({ default: false })
  locked: boolean;

  @Column({ name: 'approved_at', type: 'timestamptz', nullable: true })
  approvedAt: Date | null;

  @Column({ name: 'approved_by', type: 'uuid', nullable: true })
  approvedBy: string | null;

  @Column({ name: 'employer_approval_ip', type: 'varchar', length: 45, nullable: true })
  employerApprovalIp: string | null;

  @Column({
    name: 'employer_approval_timestamp',
    type: 'timestamptz',
    nullable: true,
  })
  employerApprovalTimestamp: Date | null;

  @Column({
    name: 'commission_approval_user_id',
    type: 'uuid',
    nullable: true,
  })
  commissionApprovalUserId: string | null;

  @Column({
    name: 'commission_approval_timestamp',
    type: 'timestamptz',
    nullable: true,
  })
  commissionApprovalTimestamp: Date | null;

  @Column({
    name: 'employer_logs_approved_at',
    type: 'timestamptz',
    nullable: true,
  })
  employerLogsApprovedAt: Date | null;

  @Column({
    name: 'academic_finalized_at',
    type: 'timestamptz',
    nullable: true,
  })
  academicFinalizedAt: Date | null;

  @Column({
    name: 'academic_finalized_by',
    type: 'uuid',
    nullable: true,
  })
  academicFinalizedBy: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}
