import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { InternshipEntity } from './internship.entity';
import { UserEntity } from './user.entity';
import { EvaluationMethod } from '../../../domain/enums/evaluation-method.enum';
import { CriterionGrade } from '../../../domain/entities/employer-evaluation.entity';

@Entity('employer_evaluations')
@Index('uq_employer_evaluation_active_internship', ['internshipId'], {
  unique: true,
  where: '"superseded_at" IS NULL',
})
export class EmployerEvaluationEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'internship_id', type: 'uuid' })
  internshipId: string;

  @ManyToOne(() => InternshipEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'internship_id' })
  internship: InternshipEntity;

  @Column({ type: 'enum', enum: EvaluationMethod })
  method: EvaluationMethod;

  @Column({ name: 'employer_name', length: 255 })
  employerName: string;

  @Column({ name: 'entered_by', type: 'uuid', nullable: true })
  enteredBy: string | null;

  @ManyToOne(() => UserEntity, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'entered_by' })
  academic: UserEntity | null;

  @Column({ name: 'grades', type: 'jsonb' })
  grades: Record<string, CriterionGrade>;

  @Column({ type: 'text', nullable: true })
  comments: string | null;

  @Column({ name: 'scanned_sicil_fisi_path', type: 'varchar', length: 500, nullable: true })
  scannedSicilFisiPath: string | null;

  @Column({ name: 'submitted_at', type: 'timestamptz', default: () => 'NOW()' })
  submittedAt: Date;

  @Column({ name: 'superseded_at', type: 'timestamptz', nullable: true })
  supersededAt: Date | null;

  @Column({ name: 'superseded_by', type: 'uuid', nullable: true })
  supersededBy: string | null;

  @Column({ name: 'superseded_reason', type: 'text', nullable: true })
  supersededReason: string | null;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}
