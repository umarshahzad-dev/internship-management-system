import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
  Index,
} from 'typeorm';
import { InternshipEntity } from './internship.entity';
import { EmployerTokenType } from '../../../domain/enums/employer-token-type.enum';

@Entity('employer_tokens')
@Index('idx_employer_tokens_internship_id', ['internshipId'])
@Index('idx_employer_tokens_token_hash', ['tokenHash'])
export class EmployerTokenEntity {
  @PrimaryColumn({ name: 'token_hash', type: 'char', length: 64 })
  tokenHash: string;

  @Column({ name: 'internship_id', type: 'uuid' })
  internshipId: string;

  @ManyToOne(() => InternshipEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'internship_id' })
  internship: InternshipEntity;

  @Column({
    type: 'varchar',
    length: 50,
    default: EmployerTokenType.EVALUATION,
  })
  tokenType: EmployerTokenType;

  @Column({ name: 'expires_at', type: 'timestamptz' })
  expiresAt: Date;

  @Column({ name: 'is_used', default: false })
  isUsed: boolean;

  @Column({ name: 'used_at', type: 'timestamptz', nullable: true })
  usedAt: Date | null;

  @Column({ name: 'consumed_at', type: 'timestamptz', nullable: true })
  consumedAt: Date | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;
}
