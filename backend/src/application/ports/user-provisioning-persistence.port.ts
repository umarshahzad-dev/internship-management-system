import { User } from '../../domain/entities/user.entity';
import { UserSecurityState } from '../../domain/entities/user-security-state.entity';

export interface ProvisionUserOutboxMessage {
  recipientEmail: string;
  subject: string;
  body: string;
}

export interface ProvisionUserInput {
  user: User;
  securityState: UserSecurityState;
  outboxMessage?: ProvisionUserOutboxMessage | null;
}

export abstract class IUserProvisioningPersistence {
  abstract provisionUser(input: ProvisionUserInput): Promise<User>;
}
