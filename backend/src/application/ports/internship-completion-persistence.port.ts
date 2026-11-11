import { Internship } from '../../domain/entities/internship.entity';
import { InternshipStatus } from '../../domain/enums/internship-status.enum';

export interface InternshipCompletionPersistenceInput {
  internship: Internship;
  previousStatus: InternshipStatus;
  currentUserId: string;
  now: Date;
  tokenHash: string;
  expiresAt: Date;
  supervisorEmail: string | null;
  companyContactEmail: string | null | undefined;
  evaluationLink: string;
}

export abstract class IInternshipCompletionPersistence {
  abstract persistTransaction(
    input: InternshipCompletionPersistenceInput,
  ): Promise<void>;
}
