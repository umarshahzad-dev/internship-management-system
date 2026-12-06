import { randomBytes, randomUUID } from 'crypto';
import { User } from '../../../domain/entities/user.entity';
import { UserSecurityState } from '../../../domain/entities/user-security-state.entity';
import { Email } from '../../../domain/value-objects/email.vo';
import { Password } from '../../../domain/value-objects/password.vo';
import { Role, UserRole } from '../../../domain/value-objects/role.vo';
import { isValidTcKimlik } from '../../../domain/policies/tc-kimlik.validator';
import { IUserRepository } from '../../ports/user.repository.port';
import { IUserSecurityStateRepository } from '../../ports/user-security-state.repository.port';
import { IPasswordHasher } from '../../ports/password-hasher.port';
import { IDateProvider } from '../../ports/date-provider.port';
import { INotificationOutboxWriter } from '../../ports/notification-outbox-writer.port';
import { IApplicationLogger } from '../../ports/application-logger.port';
import { IUserProvisioningPersistence } from '../../ports/user-provisioning-persistence.port';
import { DomainException } from '../../../common/exceptions/domain.exception';
import { escapeHtml } from '../../../common/utils/html-escape';

export { isValidTcKimlik };

export interface CreateUserInput {
  email: string;
  password?: string;
  role: UserRole;
  firstName: string;
  lastName: string;
  studentNumber?: string | null;
  departmentId?: string | null;
  tcKimlik?: string | null;
}

export interface CreateUserResult {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  departmentId: string | null;
  studentNumber: string | null;
  tcKimlik: string | null;
  isActive: boolean;
}

export class CreateUserUseCase {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly securityStateRepository: IUserSecurityStateRepository,
    private readonly passwordHasher: IPasswordHasher,
    private readonly dateProvider: IDateProvider,
    private readonly outboxWriter: INotificationOutboxWriter,
    private readonly logger: IApplicationLogger,
    private readonly userProvisioningPersistence?: IUserProvisioningPersistence,
  ) {}

  async execute(input: CreateUserInput): Promise<CreateUserResult> {
    const email = new Email(input.email);
    const existing = await this.userRepository.findByEmail(email);
    if (existing) {
      throw new DomainException(
        'CONFLICT',
        'User with this email already exists',
      );
    }

    const temporaryPassword = input.password ?? `Kt${randomBytes(9).toString('base64url')}7a`;
    const password = new Password(temporaryPassword);
    const role = new Role(input.role);
    let departmentId = input.departmentId ?? null;
    let studentNumber = input.studentNumber ?? null;
    if (role.getValue() === UserRole.ADMIN) {
      departmentId = null;
      studentNumber = null;
    } else if (!departmentId) {
      throw new DomainException('VALIDATION_ERROR', 'Department is required for this role');
    }
    if (role.getValue() === UserRole.STUDENT && !studentNumber) {
      throw new DomainException('VALIDATION_ERROR', 'Student number is required for students');
    }

    const tcKimlik = input.tcKimlik ? input.tcKimlik.trim() : null;
    if (role.getValue() === UserRole.STUDENT && !tcKimlik) {
      throw new DomainException(
        'VALIDATION_ERROR',
        'Öğrenciler için T.C. Kimlik Numarası zorunludur',
      );
    }
    if (tcKimlik && !isValidTcKimlik(tcKimlik)) {
      throw new DomainException('VALIDATION_ERROR', 'Geçersiz T.C. Kimlik Numarası');
    }

    const now = this.dateProvider.now();
    const passwordHash = await this.passwordHasher.hash(password.toValue());

    const user = new User(
      randomUUID(),
      departmentId,
      email,
      passwordHash,
      role,
      input.firstName,
      input.lastName,
      studentNumber,
      null,
      true,
      null,
      now,
      now,
      true,
      tcKimlik,
    );

    const securityState = new UserSecurityState(
      user.id,
      0,
      null,
      now,
      now,
    );
    const outboxMessage = !input.password
      ? {
          recipientEmail: email.toValue(),
          subject: 'KTÜN IMAS - Hesabınız Oluşturuldu',
          body: `<p>Sayın ${escapeHtml(input.firstName)} ${escapeHtml(input.lastName)},</p><p>KTÜN IMAS sistemine kaydınız oluşturulmuştur.</p><p><strong>E-posta:</strong> ${escapeHtml(email.toValue())}<br/><strong>Geçici Şifre:</strong> ${escapeHtml(temporaryPassword)}</p><p>İlk girişten sonra şifrenizi değiştirmeniz istenecektir.</p>`,
        }
      : null;

    let savedUser: User;
    if (this.userProvisioningPersistence) {
      savedUser = await this.userProvisioningPersistence.provisionUser({
        user,
        securityState,
        outboxMessage,
      });
    } else {
      savedUser = await this.userRepository.create(user);
      await this.securityStateRepository.create(securityState);
      if (outboxMessage) {
        await this.outboxWriter.savePending(outboxMessage);
      }
    }

    return {
      id: savedUser.id,
      email: savedUser.email.toValue(),
      firstName: savedUser.firstName,
      lastName: savedUser.lastName,
      role: savedUser.role.getValue(),
      departmentId: savedUser.departmentId,
      studentNumber: savedUser.studentNumber,
      tcKimlik: savedUser.tcKimlik,
      isActive: savedUser.isActive,
    };
  }
}
