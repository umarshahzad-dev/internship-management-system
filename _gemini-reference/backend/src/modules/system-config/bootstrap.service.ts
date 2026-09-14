import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { ISystemConfigRepository } from '../../application/ports/system-config.repository.port';
import { IUserRepository } from '../../application/ports/user.repository.port';
import { IPasswordHasher } from '../../application/ports/password-hasher.port';
import { User } from '../../domain/entities/user.entity';
import { Email } from '../../domain/value-objects/email.vo';
import { Role, UserRole } from '../../domain/value-objects/role.vo';

@Injectable()
export class BootstrapService implements OnApplicationBootstrap {
  private readonly logger = new Logger(BootstrapService.name);

  constructor(
    private readonly configRepo: ISystemConfigRepository,
    private readonly userRepo: IUserRepository,
    private readonly passwordHasher: IPasswordHasher,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    await this.bootstrapConfigs();
    await this.bootstrapAdmin();
  }

  private async bootstrapConfigs(): Promise<void> {
    const defaults = [
      { key: 'ACADEMIC_YEAR', value: '2026-2027', description: 'Aktif akademik yarıyıl', isPublic: true },
      { key: 'ACTIVE_SEMESTER', value: 'YAZ', description: 'Aktif yarıyıl dönemi (GÜZ/BAHAR/YAZ)', isPublic: true },
      { key: 'MAINTENANCE_MODE', value: 'false', description: 'Sistem bakım modu durumu', isPublic: true },
      { key: 'MAX_DAILY_LOG_LENGTH', value: '2000', description: 'Günlük staj kaydı maksimum karakter sınırı', isPublic: true },
    ];

    for (const def of defaults) {
      const existing = await this.configRepo.findByKey(def.key);
      if (!existing) {
        await this.configRepo.upsert(def.key, def.value, def.description, def.isPublic);
        this.logger.log(`Initialized default system config '${def.key}' = '${def.value}'`);
      }
    }
  }

  private async bootstrapAdmin(): Promise<void> {
    if (process.env.SEED_ADMIN !== 'true') {
      return;
    }

    const allUsers = await this.userRepo.findAll();
    const adminExists = allUsers.some((u) => u.role.isAdmin());
    if (adminExists) {
      return;
    }

    const email = process.env.ADMIN_EMAIL;
    const password = process.env.ADMIN_PASSWORD;

    if (!email || !password) {
      this.logger.error('SEED_ADMIN=true but ADMIN_EMAIL or ADMIN_PASSWORD is missing in environment');
      return;
    }

    if (password.length < 8) {
      this.logger.error('SEED_ADMIN=true but ADMIN_PASSWORD is fewer than 8 characters');
      return;
    }

    const passwordHash = await this.passwordHasher.hash(password);
    const now = new Date();
    const adminUser = new User(
      randomUUID(),
      null,
      new Email(email),
      passwordHash,
      new Role(UserRole.ADMIN),
      'Sistem',
      'Yöneticisi',
      null,
      null,
      true,
      null,
      now,
      now,
      false,
    );

    await this.userRepo.create(adminUser);
    this.logger.log(`Admin user created successfully via SEED_ADMIN bootstrap (${email})`);
  }
}
