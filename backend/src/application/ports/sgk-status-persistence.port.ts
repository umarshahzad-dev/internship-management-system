import { Internship } from '../../domain/entities/internship.entity';
import { SgkTracking } from '../../domain/entities/sgk-tracking.entity';
import { SgkStatus } from '../../domain/enums/sgk-status.enum';

export interface PersistSgkStatusChangeInput {
  tracking: SgkTracking;
  internship: Internship;
  newStatus: SgkStatus;
  userId: string;
  changedAt: Date;
  shouldTransitionInternship: boolean;
}

export abstract class ISgkStatusPersistence {
  abstract persistStatusChange(input: PersistSgkStatusChangeInput): Promise<void>;
}
