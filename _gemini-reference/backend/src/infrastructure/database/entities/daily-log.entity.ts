import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
  UpdateDateColumn,
} from 'typeorm';
import { InternshipEntity } from './internship.entity';

@Entity('daily_logs')
@Index('idx_daily_logs_internship_id', ['internshipId'])
@Index('idx_daily_logs_internship_revision', ['internshipId', 'revisionFlagged'])
@Unique('uq_daily_log_internship_date', ['internshipId', 'logDate'])
export class DailyLogEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'internship_id', type: 'uuid' })
  internshipId: string;

  @ManyToOne(() => InternshipEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'internship_id' })
  internship: InternshipEntity;

  @Column({ name: 'log_date', type: 'date' })
  logDate: Date;

  @Column({ type: 'text' })
  content: string;

  @Column({ type: 'text', nullable: true })
  department: string | null;

  @Column({ name: 'attachment_storage_key', type: 'text', nullable: true })
  attachmentStorageKey: string | null;

  @Column({ name: 'revision_flagged', type: 'boolean', default: false })
  revisionFlagged: boolean;

  @Column({ name: 'revision_note', type: 'text', nullable: true })
  revisionNote: string | null;

  @Column({ name: 'revision_requested', type: 'boolean', default: false })
  revisionRequested: boolean;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}
