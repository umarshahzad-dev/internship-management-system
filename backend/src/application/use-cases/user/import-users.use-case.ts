import { randomBytes, randomUUID } from 'crypto';
import { User } from '../../../domain/entities/user.entity';
import { UserSecurityState } from '../../../domain/entities/user-security-state.entity';
import { Department } from '../../../domain/entities/department.entity';
import { Email } from '../../../domain/value-objects/email.vo';
import { Role, UserRole } from '../../../domain/value-objects/role.vo';
import { isValidTcKimlik } from '../../../domain/policies/tc-kimlik.validator';
import { IUserRepository } from '../../ports/user.repository.port';
import { IUserSecurityStateRepository } from '../../ports/user-security-state.repository.port';
import { IDepartmentRepository } from '../../ports/department.repository.port';
import { IPasswordHasher } from '../../ports/password-hasher.port';
import { IDateProvider } from '../../ports/date-provider.port';
import { INotificationOutboxWriter } from '../../ports/notification-outbox-writer.port';
import { IApplicationLogger } from '../../ports/application-logger.port';
import { IUserProvisioningPersistence } from '../../ports/user-provisioning-persistence.port';
import { IUserImportCsvParser } from '../../ports/user-import-csv-parser.port';
import { escapeHtml } from '../../../common/utils/html-escape';

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function isUuidString(value: string): boolean {
  return UUID_PATTERN.test(value);
}

export interface ImportResult {
  imported: number;
  errors: Array<{ row: number; message: string }>;
}

interface CsvRow {
  email: string;
  password: string | null;
  role: UserRole;
  firstName: string;
  lastName: string;
  studentNumber: string | null;
  departmentId: string | null;
  tcKimlik: string | null;
}

function parseCsvFallback(csvContent: string): Array<Record<string, unknown>> {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < csvContent.length; i += 1) {
    const ch = csvContent[i];
    if (inQuotes) {
      if (ch === '"' && csvContent[i + 1] === '"') {
        cell += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell);
      cell = '';
    } else if (ch === '\r' || ch === '\n') {
      if (ch === '\r' && csvContent[i + 1] === '\n') {
        i += 1;
      }
      row.push(cell);
      if (row.some((value) => value.trim().length > 0)) {
        rows.push(row);
      }
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }

  row.push(cell);
  if (row.some((value) => value.trim().length > 0)) {
    rows.push(row);
  }

  if (rows.length < 2) {
    return [];
  }

  const headers = rows[0].map((header) => header.trim().toLowerCase());
  return rows.slice(1).map((values) => {
    const record: Record<string, unknown> = {};
    headers.forEach((header, index) => {
      record[header] = values[index] ?? '';
    });
    return record;
  });
}

export class ImportUsersUseCase {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly securityStateRepository: IUserSecurityStateRepository,
    private readonly departmentRepository: IDepartmentRepository,
    private readonly passwordHasher: IPasswordHasher,
    private readonly dateProvider: IDateProvider,
    private readonly outboxWriter: INotificationOutboxWriter,
    private readonly logger: IApplicationLogger,
    private readonly userProvisioningPersistence?: IUserProvisioningPersistence,
    private readonly csvParser?: IUserImportCsvParser,
  ) {}

  async execute(fileBuffer: Buffer): Promise<ImportResult> {
    const csvContent = fileBuffer.toString('utf-8');
    const parsedRows = this.csvParser
      ? this.csvParser.parse(csvContent)
      : parseCsvFallback(csvContent);

    const errors: Array<{ row: number; message: string }> = [];
    let imported = 0;

    for (let i = 0; i < parsedRows.length; i++) {
      const rawRow = parsedRows[i];
      const rowNumber = i + 2;

      try {
        const row: Record<string, string> = {};
        for (const [key, value] of Object.entries(rawRow)) {
          row[key] = String(value).trim();
        }

        const csvRow = await this.validateAndMapRow(row);
        const existingUser = csvRow.departmentId
          ? await this.userRepository.findByDepartmentAndStudentNumber(
              csvRow.departmentId,
              csvRow.studentNumber,
            )
          : null;

        if (existingUser) {
          const updatedUser = User.update(existingUser, {
            email: new Email(csvRow.email),
            role: new Role(csvRow.role),
            firstName: csvRow.firstName,
            lastName: csvRow.lastName,
            studentNumber: csvRow.studentNumber ?? existingUser.studentNumber,
            tcKimlik: csvRow.tcKimlik !== null ? csvRow.tcKimlik : existingUser.tcKimlik,
            updatedAt: this.dateProvider.now(),
          });
          await this.userRepository.update(updatedUser);
        } else {
          const generatedPassword = this.generateSecurePassword();
          const passwordHash = await this.passwordHasher.hash(generatedPassword);
          const now = this.dateProvider.now();
          const email = new Email(csvRow.email);
          const user = new User(
            randomUUID(),
            csvRow.departmentId,
            email,
            passwordHash,
            new Role(csvRow.role),
            csvRow.firstName,
            csvRow.lastName,
            csvRow.studentNumber,
            null,
            true,
            null,
            now,
            now,
            true,
            csvRow.tcKimlik,
          );
          const securityState = new UserSecurityState(user.id, 0, null, now, now);
          const outboxMessage = {
            recipientEmail: email.toValue(),
            subject: 'KTÜN IMAS - Hesabınız Oluşturuldu',
            body: `<p>Sayın ${escapeHtml(csvRow.firstName)} ${escapeHtml(csvRow.lastName)},</p><p>KTÜN IMAS sistemine kaydınız oluşturulmuştur.</p><p><strong>E-posta:</strong> ${escapeHtml(email.toValue())}<br/><strong>Geçici Şifre:</strong> ${escapeHtml(generatedPassword)}</p><p>İlk girişten sonra şifrenizi değiştirmeniz istenecektir.</p>`,
          };

          if (this.userProvisioningPersistence) {
            await this.userProvisioningPersistence.provisionUser({
              user,
              securityState,
              outboxMessage,
            });
          } else {
            const savedUser = await this.userRepository.create(user);
            const fallbackSecurity = new UserSecurityState(
              savedUser.id,
              0,
              null,
              now,
              now,
            );
            await this.securityStateRepository.create(fallbackSecurity);
            await this.outboxWriter.savePending(outboxMessage);
          }
        }

        imported++;
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Unknown error';
        errors.push({ row: rowNumber, message });
      }
    }

    return { imported, errors };
  }

  private async validateAndMapRow(row: Record<string, string>): Promise<CsvRow> {
    const email = row['email'] || row['e-posta'];
    const password = row['password'] || null;
    const role = row['role'] as UserRole;
    const firstName = row['firstname'] || row['first_name'] || row['ad'];
    const lastName = row['lastname'] || row['last_name'] || row['soyad'];
    const studentNumber =
      row['studentnumber'] || row['student_number'] || row['öğrenci numarası'] || null;
    const departmentValue =
      row['department'] || row['departmentid'] || row['department_id'] || row['bölüm'];
    const rawTcKimlik =
      row['tckimlik'] || row['tc_kimlik'] || row['tc kimlik'] || row['tc kimlik numarası'] || '';
    const tcKimlik = rawTcKimlik ? rawTcKimlik.trim() : null;

    if (!email) throw new Error('Missing email');
    if (!role) throw new Error('Missing role');
    if (!firstName) throw new Error('Missing first name');
    if (!lastName) throw new Error('Missing last name');
    if (!Object.values(UserRole).includes(role)) {
      throw new Error(`Invalid role: ${role}`);
    }
    if (role !== UserRole.ADMIN && !departmentValue) {
      throw new Error('Department is required for this role');
    }
    if (role === UserRole.STUDENT && !studentNumber) {
      throw new Error('Student number is required for students');
    }
    if (tcKimlik && !isValidTcKimlik(tcKimlik)) {
      throw new Error('Geçersiz T.C. Kimlik Numarası');
    }

    let departmentId: string | null = null;
    if (role === UserRole.ADMIN || !departmentValue) {
      departmentId = null;
    } else if (isUuidString(departmentValue)) {
      departmentId = departmentValue;
    } else {
      let department = await this.departmentRepository.findByName(departmentValue);
      if (!department) {
        department = await this.departmentRepository.create(
          new Department(
            randomUUID(),
            departmentValue,
            'Engineering',
            this.dateProvider.now(),
            this.dateProvider.now(),
          ),
        );
      }
      departmentId = department.id;
    }

    return {
      email,
      password,
      role,
      firstName,
      lastName,
      studentNumber,
      departmentId,
      tcKimlik,
    };
  }

  private generateSecurePassword(): string {
    const length = 12;
    const lower = 'abcdefghijklmnopqrstuvwxyz';
    const upper = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const digits = '0123456789';
    const all = lower + upper + digits;

    let password = '';
    password += lower[randomBytes(1)[0] % lower.length];
    password += upper[randomBytes(1)[0] % upper.length];
    password += digits[randomBytes(1)[0] % digits.length];

    for (let i = 3; i < length; i++) {
      password += all[randomBytes(1)[0] % all.length];
    }

    const passwordArray = password.split('');
    for (let i = passwordArray.length - 1; i > 0; i--) {
      const j = randomBytes(1)[0] % (i + 1);
      [passwordArray[i], passwordArray[j]] = [passwordArray[j], passwordArray[i]];
    }
    return passwordArray.join('');
  }
}
