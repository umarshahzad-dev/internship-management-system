import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as argon2 from 'argon2';
import { createHash } from 'crypto';
import { DepartmentEntity } from '../infrastructure/database/entities/department.entity';
import { UserEntity } from '../infrastructure/database/entities/user.entity';
import { UserSecurityStateEntity } from '../infrastructure/database/entities/user-security-state.entity';
import { DocumentTypeEntity } from '../infrastructure/database/entities/document-type.entity';
import { SystemConfigEntity } from '../infrastructure/database/entities/system-config.entity';
import { CompanyEntity } from '../infrastructure/database/entities/company.entity';
import { AcademicCalendarEntity } from '../infrastructure/database/entities/academic-calendar.entity';
import { HolidayEntity } from '../infrastructure/database/entities/holiday.entity';
import { InternshipEntity } from '../infrastructure/database/entities/internship.entity';
import { ApplicationDocumentEntity } from '../infrastructure/database/entities/application-document.entity';
import { DailyLogEntity } from '../infrastructure/database/entities/daily-log.entity';
import { SgkTrackingEntity } from '../infrastructure/database/entities/sgk-tracking.entity';
import { EmployerEvaluationEntity } from '../infrastructure/database/entities/employer-evaluation.entity';
import { FinalGradeEntity } from '../infrastructure/database/entities/final-grade.entity';
import { EmployerTokenEntity } from '../infrastructure/database/entities/employer-token.entity';
import { AuditLogEntity } from '../infrastructure/database/entities/audit-log.entity';
import { NotificationOutboxEntity, OutboxStatus } from '../infrastructure/database/entities/notification-outbox.entity';
import { AnnouncementEntity } from '../infrastructure/database/entities/announcement.entity';
import { UserRole } from '../domain/value-objects/role.vo';
import { DocumentSource } from '../domain/enums/document-source.enum';
import { ApplicationDocumentStatus } from '../domain/enums/application-document-status.enum';
import { InternshipStatus } from '../domain/enums/internship-status.enum';
import { SgkStatus } from '../domain/enums/sgk-status.enum';
import { EvaluationMethod } from '../domain/enums/evaluation-method.enum';
import { EmployerTokenType } from '../domain/enums/employer-token-type.enum';
import { IFileStorage } from '../application/ports/file-storage.port';

function createDemoPdf(studentName: string, title: string): Buffer {
  return Buffer.from(
    `%PDF-1.4
1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj
2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj
3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj
4 0 obj << /Length 85 >> stream
BT
/F1 14 Tf
50 750 Td
(${title} - ${studentName} - Demo Belge) Tj
ET
endstream endobj
5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj
xref
0 6
0000000000 65535 f 
0000000009 00000 n 
0000000058 00000 n 
0000000115 00000 n 
0000000244 00000 n 
0000000380 00000 n 
trailer << /Size 6 /Root 1 0 R >>
startxref
459
%%EOF
`
  );
}

const REALISTIC_LOGS = [
  'Oryantasyon toplantısına katılındı. Çalışma ortamı, şirket içi iletişim kanalları (Slack) ve güvenlik kuralları tanıtıldı.',
  'Geliştirme ortamı kuruldu; Git, Docker ve Node.js bağımlılıkları ayarlandı. Proje reposu klonlandı.',
  'Sistem mimarisi incelendi. NestJS modül yapıları, domain entity katmanı ve repository desenleri gözden geçirildi.',
  'PostgreSQL veritabanı şeması ve ilişkisel tablolar incelendi. DDL scriptleri ve TypeORM migration dosyaları analiz edildi.',
  'REST API endpoint tasarımı üzerinde çalışıldı. Swagger (OpenAPI) dokümantasyon standartlarına uygun DTO nesneleri yazıldı.',
  'Kullanıcı kimlik doğrulama akışı incelendi; JWT erişim tokeni ve Argon2 şifreleme mekanizmaları test edildi.',
  'Kullanıcı profili güncelleme servisi için servis katmanı fonksiyonları ve birim test senaryoları kodlandı.',
  'Frontend React mimarisi ve bileşen hiyerarşisi incelendi. TailwindCSS ve shadcn UI kütüphaneleri analiz edildi.',
  'TanStack Query (React Query) cache yönetimi ve veri çekme optimizasyonları üzerine çalışıldı.',
  'MinIO S3 uyumlu nesne depolama servisi ile staj başvuru evrakları yükleme modülü entegre edildi.',
  'Vitest kütüphanesi kullanılarak servis katmanı için mock nesneler ve birim testler yazıldı.',
  'Takım içi kod inceleme (Code Review) toplantısına katılındı; PR üzerinde iletilen geribildirimler doğrultusunda refactoring yapıldı.',
  'Rol tabanlı erişim kontrolü (RBAC) yetkilendirme middleware ve guard katmanı test edildi.',
  'Form validasyonu için class-validator ve Zod şemaları oluşturuldu, hata mesajları Türkçeleştirildi.',
  'Veritabanı indeksleme stratejileri değerlendirildi, sık kullanılan filtreleme alanlarına bileşik indeksler eklendi.',
  'Asenkron outbox pattern ve e-posta bildirim kuyruğu mimarisi üzerinde inceleme yapıldı.',
  'Frontend toast mesajları ve kullanıcı hata bildirim dialog pencereleri responsive tasarıma uygun hale getirildi.',
  'Staj devam takip çizelgesi ve günlük log kayıtlarının iş günlerine göre doğrulanması algoritması kodlandı.',
  'SGK işe giriş bildirgesi durum geçiş mantığı ve yetki denetimleri incelendi.',
  'Haftalık sprint değerlendirme (Sprint Review & Retrospective) toplantısına katılım sağlandı.',
  'API yanıt süreleri optimize edildi; veritabanı N+1 sorgu problemleri join fetch kullanılarak giderildi.',
  'Frontend arama ve filtreleme bileşenlerine debounce mekanizması eklendi, sunucu yükü azaltıldı.',
  'İşveren değerlendirme formu için token tabanlı şifresiz doğrulama mimarisi test edildi.',
  'PDF oluşturma servisi için Typst entegrasyonu ve kurumsal şablon tasarımı üzerinde çalışıldı.',
  'Sistem genelinde Türkçe karakter duyarlılığı ve metin dönüşüm kontrolleri yapıldı.',
  'Dosya yükleme boyut sınırlamaları ve MIME türü güvenlik doğrulamaları güçlendirildi.',
  'Docker container ağ yapılandırması ve konteynerler arası DNS çözümlemesi incelendi.',
  'Sistem bakım modu (maintenance mode) middleware mantığı ve yetkili kullanıcı istisnaları test edildi.',
  'Bölüm staj komisyonu onay mekanizması iş akışı ve durum güncellemeleri kontrol edildi.',
  'Staj dönemi çalışmaları ve teknik kazanımlar özetlenerek staj defteri tamamlandı.',
  'Endüstriyel otomasyon PLC haberleşme protokolleri ve veri toplama hatları incelendi.',
  'Makine öğrenmesi veri ön işleme boru hattı kuruldu; eksik veriler temizlendi ve normalize edildi.',
  'Model doğrulama metrikleri (F1-score, ROC-AUC) hesaplandı ve hiperparametre optimizasyonu gerçekleştirildi.',
  'Elektrik devre simülasyonları ve sinyal işleme analizleri MATLAB ortamında koşturuldu.',
  'CAD modelleme yazılımı ile 3 boyutlu mekanik parça tasarımı yapıldı ve tolerans analizleri tamamlandı.',
  'Kalite kontrol süreçleri kapsamında üretim hattı fire oranları analiz edildi ve Pareto şeması çıkarıldı.',
  'Süreç iyileştirme için Kaizen metodolojisi adımları uygulandı ve iş akış şemaları güncellendi.',
  'İlişkisel veritabanı yedekleme ve geri yükleme (backup/restore) senaryoları test edildi.',
  'Yük testi senaryoları k6 aracı ile koşturuldu; eşzamanlı istek kapasitesi ölçüldü.',
  'Kullanıcı arayüzü erişilebilirlik (WCAG 2.1) standartları doğrultusunda klavye navigasyonu iyileştirildi.',
];

@Injectable()
export class SeedService implements OnApplicationBootstrap {
  private readonly logger = new Logger(SeedService.name);

  constructor(
    @InjectRepository(DepartmentEntity) private readonly departmentRepository: Repository<DepartmentEntity>,
    @InjectRepository(UserEntity) private readonly userRepository: Repository<UserEntity>,
    @InjectRepository(UserSecurityStateEntity) private readonly securityStateRepository: Repository<UserSecurityStateEntity>,
    @InjectRepository(DocumentTypeEntity) private readonly documentTypeRepository: Repository<DocumentTypeEntity>,
    @InjectRepository(SystemConfigEntity) private readonly systemConfigRepository: Repository<SystemConfigEntity>,
    @InjectRepository(CompanyEntity) private readonly companyRepository: Repository<CompanyEntity>,
    @InjectRepository(AcademicCalendarEntity) private readonly calendarRepository: Repository<AcademicCalendarEntity>,
    @InjectRepository(HolidayEntity) private readonly holidayRepository: Repository<HolidayEntity>,
    @InjectRepository(InternshipEntity) private readonly internshipRepository: Repository<InternshipEntity>,
    @InjectRepository(ApplicationDocumentEntity) private readonly applicationDocumentRepository: Repository<ApplicationDocumentEntity>,
    @InjectRepository(DailyLogEntity) private readonly dailyLogRepository: Repository<DailyLogEntity>,
    @InjectRepository(SgkTrackingEntity) private readonly sgkRepository: Repository<SgkTrackingEntity>,
    @InjectRepository(EmployerEvaluationEntity) private readonly evaluationRepository: Repository<EmployerEvaluationEntity>,
    @InjectRepository(FinalGradeEntity) private readonly finalGradeRepository: Repository<FinalGradeEntity>,
    @InjectRepository(EmployerTokenEntity) private readonly employerTokenRepository: Repository<EmployerTokenEntity>,
    @InjectRepository(AuditLogEntity) private readonly auditLogRepository: Repository<AuditLogEntity>,
    @InjectRepository(NotificationOutboxEntity) private readonly notificationRepository: Repository<NotificationOutboxEntity>,
    @InjectRepository(AnnouncementEntity) private readonly announcementRepository: Repository<AnnouncementEntity>,
    private readonly fileStorage: IFileStorage,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    if (process.env.NODE_ENV === 'production') {
      this.logger.warn('Seed skipped: disabled in production environment');
      return;
    }
    if (process.env.SEED !== 'true') {
      this.logger.warn('Seed skipped: requires SEED=true');
      return;
    }

    this.logger.log('Seeding realistic demo data (idempotent)...');
    const departments = await this.seedDepartments();
    const users = await this.seedUsers(departments);
    const calendars = await this.seedCalendars();
    await this.seedHolidays();
    const companies = await this.seedCompanies();
    const documentTypes = await this.seedDocumentTypes(departments);
    await this.seedInternships(users, companies, departments, calendars, documentTypes);
    await this.seedNotifications(users);
    await this.seedAuditLogs(users);
    await this.seedAnnouncements(departments);
    this.logger.log('Demo data seeding completed successfully.');
  }

  private date(value: string): Date {
    return new Date(`${value}T12:00:00.000Z`);
  }

  // 1.2 — Departments (6)
  private async seedDepartments(): Promise<Record<string, DepartmentEntity>> {
    const definitions = [
      { key: 'bilgisayar', name: 'Bilgisayar Mühendisliği', faculty: 'Bilgisayar ve Bilişim Bilimleri Fakültesi', head: 'Prof. Dr. Ahmet Yılmaz', title: 'Bölüm Başkanı' },
      { key: 'yazilim', name: 'Yazılım Mühendisliği', faculty: 'Bilgisayar ve Bilişim Bilimleri Fakültesi', head: 'Prof. Dr. Ayşe Kaya', title: 'Bölüm Başkanı' },
      { key: 'yapay_zeka', name: 'Yapay Zeka ve Veri Mühendisliği', faculty: 'Bilgisayar ve Bilişim Bilimleri Fakültesi', head: 'Prof. Dr. Mehmet Demir', title: 'Bölüm Başkanı' },
      { key: 'elektrik', name: 'Elektrik-Elektronik Mühendisliği', faculty: 'Mühendislik ve Doğa Bilimleri Fakültesi', head: 'Prof. Dr. Zeynep Şahin', title: 'Bölüm Başkanı' },
      { key: 'endustri', name: 'Endüstri Mühendisliği', faculty: 'Mühendislik ve Doğa Bilimleri Fakültesi', head: 'Prof. Dr. Ali Çelik', title: 'Bölüm Başkanı' },
      { key: 'makine', name: 'Makine Mühendisliği', faculty: 'Mühendislik ve Doğa Bilimleri Fakültesi', head: 'Prof. Dr. Fatma Öztürk', title: 'Bölüm Başkanı' },
    ];

    const result: Record<string, DepartmentEntity> = {};
    for (const def of definitions) {
      let entity = await this.departmentRepository.findOne({ where: { name: def.name } });
      if (!entity) {
        entity = this.departmentRepository.create({ name: def.name });
      }
      entity.facultyName = def.faculty;
      entity.headFullName = def.head;
      entity.headTitle = def.title;
      entity.minInternshipDays = 20;
      entity.maxInternshipDays = 60;
      result[def.key] = await this.departmentRepository.save(entity);
    }
    return result;
  }

  // 1.3 — Users (37 total)
  private async seedUsers(departments: Record<string, DepartmentEntity>): Promise<Record<string, UserEntity>> {
    const defaultPasswordHash = await argon2.hash('Test1234');
    const result: Record<string, UserEntity> = {};

    const userList: Array<{
      email: string;
      role: UserRole;
      firstName: string;
      lastName: string;
      departmentId: string | null;
      studentNumber?: string | null;
      tcKimlik?: string | null;
      phone?: string | null;
    }> = [
      // 1. Admin
      {
        email: 'admin@example.com',
        role: UserRole.ADMIN,
        firstName: 'Sistem',
        lastName: 'Yöneticisi',
        departmentId: null,
        phone: '05551112233',
      },

      // 2. Bilgisayar Mühendisliği (Academic + Admin Staff + 4 Students)
      { email: 'academic@example.com', role: UserRole.ACADEMIC, firstName: 'Ahmet', lastName: 'Yılmaz', departmentId: departments.bilgisayar.id, phone: '05552223344', tcKimlik: '10000000146' },
      { email: 'admin_staff@example.com', role: UserRole.ADMINISTRATIVE, firstName: 'Kemal', lastName: 'Demir', departmentId: departments.bilgisayar.id, phone: '05552223345' },
      { email: 'student@example.com', role: UserRole.STUDENT, firstName: 'Zeynep', lastName: 'Yıldız', departmentId: departments.bilgisayar.id, studentNumber: '20260001', phone: '05552223346', tcKimlik: '10000000146' },
      { email: 'student.c1@example.com', role: UserRole.STUDENT, firstName: 'Ali', lastName: 'Can', departmentId: departments.bilgisayar.id, studentNumber: '20260002', phone: '05552223347' },
      { email: 'student.c2@example.com', role: UserRole.STUDENT, firstName: 'Cemre', lastName: 'Kaya', departmentId: departments.bilgisayar.id, studentNumber: '20260003', phone: '05552223348' },
      { email: 'student.c3@example.com', role: UserRole.STUDENT, firstName: 'Derya', lastName: 'Şahin', departmentId: departments.bilgisayar.id, studentNumber: '20260004', phone: '05552223349' },

      // 3. Yazılım Mühendisliği (Academic + Admin Staff + 4 Students)
      { email: 'academic.se@example.com', role: UserRole.ACADEMIC, firstName: 'Ayşe', lastName: 'Kaya', departmentId: departments.yazilim.id, phone: '05553334411' },
      { email: 'admin_staff.se@example.com', role: UserRole.ADMINISTRATIVE, firstName: 'Canan', lastName: 'Öztürk', departmentId: departments.yazilim.id, phone: '05553334412' },
      { email: 'student.se1@example.com', role: UserRole.STUDENT, firstName: 'Emre', lastName: 'Aydın', departmentId: departments.yazilim.id, studentNumber: '20260005', phone: '05553334413' },
      { email: 'student.se2@example.com', role: UserRole.STUDENT, firstName: 'Buse', lastName: 'Yılmaz', departmentId: departments.yazilim.id, studentNumber: '20260006', phone: '05553334414' },
      { email: 'student.se3@example.com', role: UserRole.STUDENT, firstName: 'Kerem', lastName: 'Demir', departmentId: departments.yazilim.id, studentNumber: '20260007', phone: '05553334415' },
      { email: 'student.se4@example.com', role: UserRole.STUDENT, firstName: 'Selin', lastName: 'Koç', departmentId: departments.yazilim.id, studentNumber: '20260008', phone: '05553334416' },

      // 4. Yapay Zeka ve Veri Mühendisliği (Academic + Admin Staff + 4 Students)
      { email: 'academic.ai@example.com', role: UserRole.ACADEMIC, firstName: 'Mehmet', lastName: 'Demir', departmentId: departments.yapay_zeka.id, phone: '05554445521' },
      { email: 'admin_staff.ai@example.com', role: UserRole.ADMINISTRATIVE, firstName: 'Murat', lastName: 'Kaya', departmentId: departments.yapay_zeka.id, phone: '05554445522' },
      { email: 'student.ai1@example.com', role: UserRole.STUDENT, firstName: 'Baran', lastName: 'Öztürk', departmentId: departments.yapay_zeka.id, studentNumber: '20260009', phone: '05554445523' },
      { email: 'student.ai2@example.com', role: UserRole.STUDENT, firstName: 'Ece', lastName: 'Arslan', departmentId: departments.yapay_zeka.id, studentNumber: '20260010', phone: '05554445524' },
      { email: 'student.ai3@example.com', role: UserRole.STUDENT, firstName: 'Mert', lastName: 'Şahin', departmentId: departments.yapay_zeka.id, studentNumber: '20260011', phone: '05554445525' },
      { email: 'student.ai4@example.com', role: UserRole.STUDENT, firstName: 'İrem', lastName: 'Doğan', departmentId: departments.yapay_zeka.id, studentNumber: '20260012', phone: '05554445526' },

      // 5. Elektrik-Elektronik Mühendisliği (Academic + Admin Staff + 4 Students)
      { email: 'academic.ee@example.com', role: UserRole.ACADEMIC, firstName: 'Zeynep', lastName: 'Şahin', departmentId: departments.elektrik.id, phone: '05555556631' },
      { email: 'admin_staff.ee@example.com', role: UserRole.ADMINISTRATIVE, firstName: 'Elif', lastName: 'Şahin', departmentId: departments.elektrik.id, phone: '05555556632' },
      { email: 'student.ee1@example.com', role: UserRole.STUDENT, firstName: 'Onur', lastName: 'Çelik', departmentId: departments.elektrik.id, studentNumber: '20260013', phone: '05555556633' },
      { email: 'student.ee2@example.com', role: UserRole.STUDENT, firstName: 'Melis', lastName: 'Yıldırım', departmentId: departments.elektrik.id, studentNumber: '20260014', phone: '05555556634' },
      { email: 'student.ee3@example.com', role: UserRole.STUDENT, firstName: 'Kaan', lastName: 'Aydın', departmentId: departments.elektrik.id, studentNumber: '20260015', phone: '05555556635' },
      { email: 'student.ee4@example.com', role: UserRole.STUDENT, firstName: 'Zeynep', lastName: 'Kaya', departmentId: departments.elektrik.id, studentNumber: '20260016', phone: '05555556636' },

      // 6. Endüstri Mühendisliği (Academic + Admin Staff + 4 Students)
      { email: 'academic.ie@example.com', role: UserRole.ACADEMIC, firstName: 'Ali', lastName: 'Çelik', departmentId: departments.endustri.id, phone: '05556667741' },
      { email: 'admin_staff.ie@example.com', role: UserRole.ADMINISTRATIVE, firstName: 'Burak', lastName: 'Çelik', departmentId: departments.endustri.id, phone: '05556667742' },
      { email: 'student.ie1@example.com', role: UserRole.STUDENT, firstName: 'Cem', lastName: 'Yıldız', departmentId: departments.endustri.id, studentNumber: '20260017', phone: '05556667743' },
      { email: 'student.ie2@example.com', role: UserRole.STUDENT, firstName: 'Ayşe', lastName: 'Şen', departmentId: departments.endustri.id, studentNumber: '20260018', phone: '05556667744' },
      { email: 'student.ie3@example.com', role: UserRole.STUDENT, firstName: 'Burak', lastName: 'Acar', departmentId: departments.endustri.id, studentNumber: '20260019', phone: '05556667745' },
      { email: 'student.ie4@example.com', role: UserRole.STUDENT, firstName: 'Deniz', lastName: 'Polat', departmentId: departments.endustri.id, studentNumber: '20260020', phone: '05556667746' },

      // 7. Makine Mühendisliği (Academic + Admin Staff + 4 Students)
      { email: 'academic.me@example.com', role: UserRole.ACADEMIC, firstName: 'Fatma', lastName: 'Öztürk', departmentId: departments.makine.id, phone: '05557778851' },
      { email: 'admin_staff.me@example.com', role: UserRole.ADMINISTRATIVE, firstName: 'Deniz', lastName: 'Yıldız', departmentId: departments.makine.id, phone: '05557778852' },
      { email: 'student.me1@example.com', role: UserRole.STUDENT, firstName: 'Yusuf', lastName: 'Kılıç', departmentId: departments.makine.id, studentNumber: '20260021', phone: '05557778853' },
      { email: 'student.me2@example.com', role: UserRole.STUDENT, firstName: 'Esra', lastName: 'Tunç', departmentId: departments.makine.id, studentNumber: '20260022', phone: '05557778854' },
      { email: 'student.me3@example.com', role: UserRole.STUDENT, firstName: 'Umut', lastName: 'Yalçın', departmentId: departments.makine.id, studentNumber: '20260023', phone: '05557778855' },
      { email: 'student.me4@example.com', role: UserRole.STUDENT, firstName: 'Nazlı', lastName: 'Erdem', departmentId: departments.makine.id, studentNumber: '20260024', phone: '05557778856' },
    ];

    for (const item of userList) {
      let entity = await this.userRepository.findOne({ where: { email: item.email } });
      if (!entity) {
        entity = this.userRepository.create({ email: item.email });
      }
      entity.role = item.role;
      entity.firstName = item.firstName;
      entity.lastName = item.lastName;
      entity.departmentId = item.departmentId;
      entity.studentNumber = item.studentNumber || null;
      entity.phone = item.phone || null;
      entity.passwordHash = defaultPasswordHash;
      entity.isActive = true;
      if (item.tcKimlik) {
        entity.tcKimlik = item.tcKimlik;
      }
      const savedUser = await this.userRepository.save(entity);
      result[item.email] = savedUser;

      // Seed user security state
      let sec = await this.securityStateRepository.findOne({ where: { userId: savedUser.id } });
      if (!sec) {
        sec = this.securityStateRepository.create({ userId: savedUser.id });
      }
      sec.failedLoginAttempts = 0;
      sec.lockedUntil = null;
      await this.securityStateRepository.save(sec);
    }

    return result;
  }

  // 1.4 — Terms (3)
  private async seedCalendars(): Promise<Record<string, AcademicCalendarEntity>> {
    const termDefs = [
      {
        termName: '2024-2025 Yaz Stajı',
        applicationStart: this.date('2024-06-01'),
        applicationEnd: this.date('2024-07-15'),
        internshipStart: this.date('2024-07-20'),
        internshipEnd: this.date('2024-09-15'),
      },
      {
        termName: '2025-2026 Yaz Stajı',
        applicationStart: this.date('2025-06-01'),
        applicationEnd: this.date('2025-07-15'),
        internshipStart: this.date('2025-07-20'),
        internshipEnd: this.date('2025-09-15'),
      },
      {
        termName: '2026-2027 Yaz Stajı',
        applicationStart: this.date('2026-08-01'),
        applicationEnd: this.date('2026-10-15'),
        internshipStart: this.date('2026-08-15'),
        internshipEnd: this.date('2026-12-31'),
      },
    ];

    const result: Record<string, AcademicCalendarEntity> = {};
    for (const def of termDefs) {
      let cal = await this.calendarRepository.findOne({ where: { termName: def.termName } });
      if (!cal) {
        cal = this.calendarRepository.create({ termName: def.termName });
      }
      cal.applicationStart = def.applicationStart;
      cal.applicationEnd = def.applicationEnd;
      cal.internshipStart = def.internshipStart;
      cal.internshipEnd = def.internshipEnd;
      result[def.termName] = await this.calendarRepository.save(cal);
    }
    return result;
  }

  // 1.5 — Holidays
  private async seedHolidays(): Promise<void> {
    const fixedHolidays = [
      { monthDay: '01-01', name: 'Yılbaşı' },
      { monthDay: '04-23', name: 'Ulusal Egemenlik ve Çocuk Bayramı' },
      { monthDay: '05-01', name: 'Emek ve Dayanışma Günü' },
      { monthDay: '05-19', name: "Atatürk'ü Anma, Gençlik ve Spor Bayramı" },
      { monthDay: '07-15', name: 'Demokrasi ve Milli Birlik Günü' },
      { monthDay: '08-30', name: 'Zafer Bayramı' },
      { monthDay: '10-29', name: 'Cumhuriyet Bayramı' },
    ];

    const religiousHolidays = [
      // 2024
      { date: '2024-04-10', name: 'Ramazan Bayramı 1. Gün' },
      { date: '2024-04-11', name: 'Ramazan Bayramı 2. Gün' },
      { date: '2024-04-12', name: 'Ramazan Bayramı 3. Gün' },
      { date: '2024-06-16', name: 'Kurban Bayramı 1. Gün' },
      { date: '2024-06-17', name: 'Kurban Bayramı 2. Gün' },
      { date: '2024-06-18', name: 'Kurban Bayramı 3. Gün' },
      { date: '2024-06-19', name: 'Kurban Bayramı 4. Gün' },
      // 2025
      { date: '2025-03-30', name: 'Ramazan Bayramı 1. Gün' },
      { date: '2025-03-31', name: 'Ramazan Bayramı 2. Gün' },
      { date: '2025-04-01', name: 'Ramazan Bayramı 3. Gün' },
      { date: '2025-06-06', name: 'Kurban Bayramı 1. Gün' },
      { date: '2025-06-07', name: 'Kurban Bayramı 2. Gün' },
      { date: '2025-06-08', name: 'Kurban Bayramı 3. Gün' },
      { date: '2025-06-09', name: 'Kurban Bayramı 4. Gün' },
      // 2026
      { date: '2026-03-20', name: 'Ramazan Bayramı 1. Gün' },
      { date: '2026-03-21', name: 'Ramazan Bayramı 2. Gün' },
      { date: '2026-03-22', name: 'Ramazan Bayramı 3. Gün' },
      { date: '2026-05-27', name: 'Kurban Bayramı 1. Gün' },
      { date: '2026-05-28', name: 'Kurban Bayramı 2. Gün' },
      { date: '2026-05-29', name: 'Kurban Bayramı 3. Gün' },
      { date: '2026-05-30', name: 'Kurban Bayramı 4. Gün' },
    ];

    const allHolidays: Array<{ date: string; name: string }> = [];
    for (const year of ['2024', '2025', '2026']) {
      for (const fix of fixedHolidays) {
        allHolidays.push({ date: `${year}-${fix.monthDay}`, name: fix.name });
      }
    }
    allHolidays.push(...religiousHolidays);

    for (const h of allHolidays) {
      const hDate = this.date(h.date);
      let existing = await this.holidayRepository.findOne({ where: { holidayDate: hDate, name: h.name } });
      if (!existing) {
        existing = this.holidayRepository.create({
          holidayDate: hDate,
          name: h.name,
          departmentId: null,
        });
        await this.holidayRepository.save(existing);
      }
    }
  }

  // 1.6 — Companies (6)
  private async seedCompanies(): Promise<Record<string, CompanyEntity>> {
    const list = [
      { name: 'Anka Yazılım A.Ş.', taxNumber: '4200000001', city: 'Konya', industry: 'Fintech', isVerified: true, isActive: true, slug: 'anka', person: 'Derya Koç', phone: '+90 332 241 1010', iban: 'TR330006100512345678901234' },
      { name: 'Selçuk Otomasyon Ltd.', taxNumber: '4200000002', city: 'Ankara', industry: 'Endüstriyel Otomasyon', isVerified: true, isActive: true, slug: 'selcuk', person: 'Selçuk Yılmaz', phone: '+90 312 385 2020', iban: 'TR440006100512345678901235' },
      { name: 'Mavi Bulut Teknoloji', taxNumber: '4200000003', city: 'İstanbul', industry: 'Cloud Servisleri', isVerified: true, isActive: true, slug: 'mavibulut', person: 'Murat Bulut', phone: '+90 212 444 3030', iban: 'TR550006100512345678901236' },
      { name: 'Eksen Enerji Sistemleri', taxNumber: '4200000004', city: 'İzmir', industry: 'Enerji', isVerified: true, isActive: true, slug: 'eksen', person: 'Ece Eksen', phone: '+90 232 464 4040', iban: 'TR660006100512345678901237' },
      { name: 'Karatay Savunma Ar-Ge', taxNumber: '4200000005', city: 'Konya', industry: 'Savunma Ar-Ge', isVerified: false, isActive: true, slug: 'karatay', person: 'Ahmet Karatay', phone: '+90 332 239 5050', iban: 'TR770006100512345678901238' },
      { name: 'Meram Bilişim', taxNumber: '4200000006', city: 'Konya', industry: 'Bilişim', isVerified: true, isActive: false, slug: 'meram', person: 'Mehmet Meram', phone: '+90 332 353 6060', iban: 'TR880006100512345678901239' },
    ];

    const result: Record<string, CompanyEntity> = {};
    for (const c of list) {
      let entity = await this.companyRepository.findOne({ where: { taxNumber: c.taxNumber } });
      if (!entity) {
        entity = this.companyRepository.create({ taxNumber: c.taxNumber });
      }
      entity.name = c.name;
      entity.city = c.city;
      entity.industry = c.industry;
      entity.isVerified = c.isVerified;
      entity.isActive = c.isActive;
      entity.address = `${c.city} Organize Sanayi Bölgesi`;
      entity.contactPerson = c.person;
      entity.contactEmail = `${c.slug}@example.com`;
      entity.contactPhone = c.phone;
      entity.iban = c.iban;
      entity.website = `https://www.${c.slug}.example`;
      result[c.slug] = await this.companyRepository.save(entity);
    }
    return result;
  }

  // 1.7 — Document Types (4 per department = 24 total)
  private async seedDocumentTypes(departments: Record<string, DepartmentEntity>): Promise<Record<string, DocumentTypeEntity[]>> {
    const docDefs = [
      { name: 'Müstehaklık Belgesi', source: DocumentSource.EXTERNAL_UPLOAD, isRequired: true, order: 1 },
      { name: 'Kimlik Fotokopisi', source: DocumentSource.EXTERNAL_UPLOAD, isRequired: true, order: 2 },
      { name: 'İşsizlik Fonu Formu', source: DocumentSource.EXTERNAL_UPLOAD, isRequired: false, order: 3 },
      { name: 'Staj Başvuru Formu', source: DocumentSource.SYSTEM_GENERATED, isRequired: false, order: 4 },
    ];

    const result: Record<string, DocumentTypeEntity[]> = {};
    for (const [deptKey, dept] of Object.entries(departments)) {
      result[deptKey] = [];
      for (const def of docDefs) {
        let docType = await this.documentTypeRepository.findOne({
          where: { departmentId: dept.id, name: def.name },
        });
        if (!docType) {
          docType = this.documentTypeRepository.create({
            departmentId: dept.id,
            name: def.name,
          });
        }
        docType.source = def.source;
        docType.isRequired = def.isRequired;
        docType.allowedFileTypes = ['pdf', 'jpg', 'png'];
        docType.maxFileSize = 5;
        docType.displayOrder = def.order;
        result[deptKey].push(await this.documentTypeRepository.save(docType));
      }
    }
    return result;
  }

  // 1.8 — Internships (Strict adherence to The Golden Rule)
  private async seedInternships(
    users: Record<string, UserEntity>,
    companies: Record<string, CompanyEntity>,
    departments: Record<string, DepartmentEntity>,
    calendars: Record<string, AcademicCalendarEntity>,
    documentTypes: Record<string, DocumentTypeEntity[]>,
  ): Promise<void> {
    const term24 = calendars['2024-2025 Yaz Stajı'];
    const term25 = calendars['2025-2026 Yaz Stajı'];
    const term26 = calendars['2026-2027 Yaz Stajı'];

    // -------------------------------------------------------------
    // PAST TERMS INTERNSHIPS (MUST ALL BE COMPLETED)
    // -------------------------------------------------------------
    // 1. student@example.com: 2 past COMPLETED (2024-2025 and 2025-2026)
    const primaryStudent = users['student@example.com'];
    if (primaryStudent) {
      await this.createOrUpdateInternship({
        student: primaryStudent,
        dept: departments.bilgisayar,
        company: companies.anka,
        term: term24,
        status: InternshipStatus.COMPLETED,
        startDate: this.date('2024-07-22'),
        endDate: this.date('2024-09-13'),
        academic: users['academic@example.com'],
        logsCount: 40,
        docTypes: documentTypes.bilgisayar,
      });
      await this.createOrUpdateInternship({
        student: primaryStudent,
        dept: departments.bilgisayar,
        company: companies.selcuk,
        term: term25,
        status: InternshipStatus.COMPLETED,
        startDate: this.date('2025-07-21'),
        endDate: this.date('2025-09-12'),
        academic: users['academic@example.com'],
        logsCount: 40,
        docTypes: documentTypes.bilgisayar,
      });
    }

    // 2. student.se4@example.com: 1 past COMPLETED in 2025-2026
    const se4 = users['student.se4@example.com'];
    if (se4) {
      await this.createOrUpdateInternship({
        student: se4,
        dept: departments.yazilim,
        company: companies.mavibulut,
        term: term25,
        status: InternshipStatus.COMPLETED,
        startDate: this.date('2025-07-21'),
        endDate: this.date('2025-08-29'),
        academic: users['academic.se@example.com'],
        logsCount: 30,
        docTypes: documentTypes.yazilim,
      });
    }

    // 3. student.ie3@example.com: 1 past COMPLETED in 2025-2026
    const ie3 = users['student.ie3@example.com'];
    if (ie3) {
      await this.createOrUpdateInternship({
        student: ie3,
        dept: departments.endustri,
        company: companies.selcuk,
        term: term25,
        status: InternshipStatus.COMPLETED,
        startDate: this.date('2025-07-21'),
        endDate: this.date('2025-08-29'),
        academic: users['academic.ie@example.com'],
        logsCount: 30,
        docTypes: documentTypes.endustri,
      });
    }

    // -------------------------------------------------------------
    // CURRENT TERM (2026-2027 Yaz Stajı) INTERNSHIPS
    // Today's date is 2026-09-14
    // -------------------------------------------------------------
    const currentPlan: Array<{
      email: string;
      deptKey: string;
      academicEmail: string;
      company: CompanyEntity;
      status: InternshipStatus;
      startDate: Date;
      endDate: Date;
      logsCount: number;
      academicNote?: string;
    }> = [
      // Bilgisayar Mühendisliği
      // student: no active (2 past COMPLETED above)
      {
        email: 'student.c1@example.com',
        deptKey: 'bilgisayar',
        academicEmail: 'academic@example.com',
        company: companies.anka,
        status: InternshipStatus.PENDING_COMMISSION,
        startDate: this.date('2026-10-01'),
        endDate: this.date('2026-11-30'),
        logsCount: 0,
      },
      {
        email: 'student.c2@example.com',
        deptKey: 'bilgisayar',
        academicEmail: 'academic@example.com',
        company: companies.anka,
        status: InternshipStatus.ONGOING,
        startDate: this.date('2026-08-17'),
        endDate: this.date('2026-09-25'),
        logsCount: 20,
      },
      {
        email: 'student.c3@example.com',
        deptKey: 'bilgisayar',
        academicEmail: 'academic@example.com',
        company: companies.anka,
        status: InternshipStatus.COMPLETED,
        startDate: this.date('2026-06-01'),
        endDate: this.date('2026-07-30'),
        logsCount: 20,
      },

      // Yazılım Mühendisliği
      {
        email: 'student.se1@example.com',
        deptKey: 'yazilim',
        academicEmail: 'academic.se@example.com',
        company: companies.mavibulut,
        status: InternshipStatus.DRAFT,
        startDate: this.date('2026-10-01'),
        endDate: this.date('2026-11-30'),
        logsCount: 0,
      },
      {
        email: 'student.se2@example.com',
        deptKey: 'yazilim',
        academicEmail: 'academic.se@example.com',
        company: companies.mavibulut,
        status: InternshipStatus.PENDING_EVALUATION,
        startDate: this.date('2026-08-17'),
        endDate: this.date('2026-09-18'), // ends after 2026-09-14 as per Section 1.1 / V1
        logsCount: 20,
      },
      {
        email: 'student.se3@example.com',
        deptKey: 'yazilim',
        academicEmail: 'academic.se@example.com',
        company: companies.mavibulut,
        status: InternshipStatus.REVISION_REQUESTED,
        startDate: this.date('2026-10-01'),
        endDate: this.date('2026-11-30'),
        logsCount: 0,
        academicNote: 'Lütfen staj tarihlerini ve müstehaklık belgesini kontrol ederek yeniden yükleyiniz.',
      },
      // student.se4: no active (1 past COMPLETED above)

      // Yapay Zeka ve Veri Mühendisliği
      {
        email: 'student.ai1@example.com',
        deptKey: 'yapay_zeka',
        academicEmail: 'academic.ai@example.com',
        company: companies.anka,
        status: InternshipStatus.APPROVED_PENDING_SGK,
        startDate: this.date('2026-10-01'),
        endDate: this.date('2026-11-30'),
        logsCount: 0,
      },
      {
        email: 'student.ai2@example.com',
        deptKey: 'yapay_zeka',
        academicEmail: 'academic.ai@example.com',
        company: companies.anka,
        status: InternshipStatus.ONGOING,
        startDate: this.date('2026-08-17'),
        endDate: this.date('2026-09-25'),
        logsCount: 25,
      },
      {
        email: 'student.ai3@example.com',
        deptKey: 'yapay_zeka',
        academicEmail: 'academic.ai@example.com',
        company: companies.anka,
        status: InternshipStatus.REJECTED,
        startDate: this.date('2026-08-15'),
        endDate: this.date('2026-09-10'),
        logsCount: 0,
        academicNote: 'Firma faaliyet alanı yapay zeka bölümü staj yönergesine uygun bulunmamıştır.',
      },
      {
        email: 'student.ai4@example.com',
        deptKey: 'yapay_zeka',
        academicEmail: 'academic.ai@example.com',
        company: companies.anka,
        status: InternshipStatus.COMPLETED,
        startDate: this.date('2026-06-01'),
        endDate: this.date('2026-07-30'),
        logsCount: 20,
      },

      // Elektrik-Elektronik Mühendisliği
      {
        email: 'student.ee1@example.com',
        deptKey: 'elektrik',
        academicEmail: 'academic.ee@example.com',
        company: companies.eksen,
        status: InternshipStatus.WITHDRAWN,
        startDate: this.date('2026-08-15'),
        endDate: this.date('2026-09-10'),
        logsCount: 0,
        academicNote: 'Öğrencinin feragat dilekçesi doğrultusunda staj kaydı iptal edilmiştir.',
      },
      {
        email: 'student.ee2@example.com',
        deptKey: 'elektrik',
        academicEmail: 'academic.ee@example.com',
        company: companies.eksen,
        status: InternshipStatus.COMPLETED,
        startDate: this.date('2026-06-01'),
        endDate: this.date('2026-07-30'),
        logsCount: 20,
      },
      {
        email: 'student.ee3@example.com',
        deptKey: 'elektrik',
        academicEmail: 'academic.ee@example.com',
        company: companies.eksen,
        status: InternshipStatus.PENDING_COMMISSION,
        startDate: this.date('2026-10-01'),
        endDate: this.date('2026-11-30'),
        logsCount: 0,
      },
      {
        email: 'student.ee4@example.com',
        deptKey: 'elektrik',
        academicEmail: 'academic.ee@example.com',
        company: companies.eksen,
        status: InternshipStatus.ONGOING,
        startDate: this.date('2026-08-17'),
        endDate: this.date('2026-09-25'),
        logsCount: 15,
      },

      // Endüstri Mühendisliği
      {
        email: 'student.ie1@example.com',
        deptKey: 'endustri',
        academicEmail: 'academic.ie@example.com',
        company: companies.selcuk,
        status: InternshipStatus.APPROVED_PENDING_SGK,
        startDate: this.date('2026-10-01'),
        endDate: this.date('2026-11-30'),
        logsCount: 0,
      },
      {
        email: 'student.ie2@example.com',
        deptKey: 'endustri',
        academicEmail: 'academic.ie@example.com',
        company: companies.selcuk,
        status: InternshipStatus.DRAFT,
        startDate: this.date('2026-10-01'),
        endDate: this.date('2026-11-30'),
        logsCount: 0,
      },
      {
        email: 'student.ie3@example.com',
        deptKey: 'endustri',
        academicEmail: 'academic.ie@example.com',
        company: companies.selcuk,
        status: InternshipStatus.COMPLETED,
        startDate: this.date('2026-06-01'),
        endDate: this.date('2026-07-30'),
        logsCount: 20,
      },
      {
        email: 'student.ie4@example.com',
        deptKey: 'endustri',
        academicEmail: 'academic.ie@example.com',
        company: companies.selcuk,
        status: InternshipStatus.PENDING_EVALUATION,
        startDate: this.date('2026-08-17'),
        endDate: this.date('2026-09-18'), // ends after 2026-09-14 as per Section 1.1 / V1
        logsCount: 20,
      },

      // Makine Mühendisliği
      {
        email: 'student.me1@example.com',
        deptKey: 'makine',
        academicEmail: 'academic.me@example.com',
        company: companies.karatay,
        status: InternshipStatus.ONGOING,
        startDate: this.date('2026-08-03'), // starts earlier so 30 business days span 2026-09-14
        endDate: this.date('2026-09-25'),
        logsCount: 30,
      },
      {
        email: 'student.me2@example.com',
        deptKey: 'makine',
        academicEmail: 'academic.me@example.com',
        company: companies.karatay,
        status: InternshipStatus.COMPLETED,
        startDate: this.date('2026-06-01'),
        endDate: this.date('2026-07-30'),
        logsCount: 20,
      },
      {
        email: 'student.me3@example.com',
        deptKey: 'makine',
        academicEmail: 'academic.me@example.com',
        company: companies.karatay,
        status: InternshipStatus.REVISION_REQUESTED,
        startDate: this.date('2026-10-01'),
        endDate: this.date('2026-11-30'),
        logsCount: 0,
        academicNote: 'Staj başvuru belgesindeki şirket yetkilisi imza ve kaşesi eksiktir. Güncelleyiniz.',
      },
      {
        email: 'student.me4@example.com',
        deptKey: 'makine',
        academicEmail: 'academic.me@example.com',
        company: companies.karatay,
        status: InternshipStatus.REJECTED,
        startDate: this.date('2026-08-15'),
        endDate: this.date('2026-09-10'),
        logsCount: 0,
        academicNote: 'Belirtilen staj yerinde yetkili makine mühendisi bulunmamaktadır.',
      },
    ];

    for (const item of currentPlan) {
      const student = users[item.email];
      if (!student) continue;

      const dept = departments[item.deptKey];
      const academic = users[item.academicEmail] || users['academic@example.com'];

      await this.createOrUpdateInternship({
        student,
        dept,
        company: item.company,
        term: term26,
        status: item.status,
        startDate: item.startDate,
        endDate: item.endDate,
        academic,
        logsCount: item.logsCount,
        academicNote: item.academicNote,
        docTypes: documentTypes[item.deptKey],
      });
    }
  }

  private async createOrUpdateInternship(params: {
    student: UserEntity;
    dept: DepartmentEntity;
    company: CompanyEntity;
    term: AcademicCalendarEntity;
    status: InternshipStatus;
    startDate: Date;
    endDate: Date;
    academic: UserEntity | null;
    logsCount: number;
    docTypes: DocumentTypeEntity[];
    academicNote?: string;
  }): Promise<InternshipEntity> {
    const { student, dept, company, term, status, startDate, endDate, academic, logsCount, docTypes, academicNote } = params;

    let internship = await this.internshipRepository.findOne({
      where: { studentId: student.id, startDate },
    });

    if (!internship) {
      internship = this.internshipRepository.create({
        studentId: student.id,
        startDate,
      });
    }

    internship.departmentId = dept.id;
    internship.companyId = company.id;
    internship.termId = term.id;
    internship.term = term;
    internship.endDate = endDate;
    internship.status = status;
    internship.isRemote = false;
    internship.isPaidInternship = true;
    internship.scope = ['Yazılım Geliştirme', 'Veritabanı Yönetimi'];
    internship.supervisorEmail = `staj.sorumlusu@${company.taxNumber}.example`;
    internship.supervisor = {
      fullName: 'Mehmet Danışman',
      title: 'Kıdemli Mühendis',
      branch: 'Ar-Ge',
      email: internship.supervisorEmail,
    };
    internship.academicNote = academicNote || null;
    internship.locked = [
      InternshipStatus.COMPLETED,
      InternshipStatus.REJECTED,
      InternshipStatus.WITHDRAWN,
      InternshipStatus.CANCELLED,
      InternshipStatus.GRADED,
    ].includes(status);

    // Keep seeded historical timelines internally consistent for public verification.
    // The internship creation timestamp represents the student's declaration.
    if (endDate.getTime() < this.date('2026-09-15').getTime()) {
      internship.createdAt = new Date(startDate.getTime() - 30 * 24 * 60 * 60 * 1000);
      internship.employerApprovalTimestamp = new Date(startDate.getTime() - 20 * 24 * 60 * 60 * 1000);
      internship.commissionApprovalTimestamp = new Date(startDate.getTime() - 15 * 24 * 60 * 60 * 1000);
    }

    if (status === InternshipStatus.COMPLETED) {
      internship.academicFinalizedAt = new Date(endDate.getTime() + 5 * 24 * 60 * 60 * 1000);
      internship.academicFinalizedBy = academic?.id || null;
    }

    internship = await this.internshipRepository.save(internship);

    // Seed documents for non-DRAFT internships
    if (status !== InternshipStatus.DRAFT) {
      await this.attachDemoDocuments(internship, student, docTypes);
    }

    // Seed SGK tracking
    if (status === InternshipStatus.APPROVED_PENDING_SGK) {
      let sgk = await this.sgkRepository.findOne({ where: { internshipId: internship.id } });
      if (!sgk) {
        sgk = this.sgkRepository.create({ internshipId: internship.id, status: SgkStatus.PENDING });
      }
      sgk.status = SgkStatus.PENDING;
      await this.sgkRepository.save(sgk);
    } else if (
      [InternshipStatus.ONGOING, InternshipStatus.PENDING_EVALUATION, InternshipStatus.COMPLETED].includes(status)
    ) {
      let sgk = await this.sgkRepository.findOne({ where: { internshipId: internship.id } });
      if (!sgk) {
        sgk = this.sgkRepository.create({ internshipId: internship.id, status: SgkStatus.ACTIVE });
      }
      sgk.status = SgkStatus.ACTIVE;
      await this.sgkRepository.save(sgk);
    }

    // Seed Daily Logs
    if (logsCount > 0) {
      await this.seedLogsForInternship(internship, logsCount, student);
    }

    // Seed Employer Evaluation Token
    if (status === InternshipStatus.PENDING_EVALUATION) {
      const plainToken = `eval-token-${student.studentNumber || student.id.slice(0, 8)}`;
      const tokenHash = createHash('sha256').update(plainToken).digest('hex');
      let tokenRow = await this.employerTokenRepository.findOne({ where: { tokenHash } });
      if (!tokenRow) {
        tokenRow = this.employerTokenRepository.create({
          tokenHash,
          internshipId: internship.id,
          tokenType: EmployerTokenType.EVALUATION,
          expiresAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
          isUsed: false,
        });
        await this.employerTokenRepository.save(tokenRow);
      }
    }

    // Seed Employer Evaluation & Final Grade for COMPLETED
    if (status === InternshipStatus.COMPLETED) {
      await this.ensureEvaluationAndGrade(internship, academic?.id || null);
    }

    return internship;
  }

  // 1.10 — Sample PDFs
  private async attachDemoDocuments(
    internship: InternshipEntity,
    student: UserEntity,
    docTypes: DocumentTypeEntity[],
  ): Promise<void> {
    if (!docTypes || docTypes.length === 0) return;

    const studentFullName = `${student.firstName} ${student.lastName}`;
    for (const dt of docTypes.filter((d) => d.isRequired)) {
      const existing = await this.applicationDocumentRepository.findOne({
        where: { internshipId: internship.id, documentTypeId: dt.id },
      });
      if (existing) continue;

      const pdfBuffer = createDemoPdf(studentFullName, dt.name);
      const filename = `${internship.id}_${dt.name.toLowerCase().replace(/[^a-z0-9]/g, '_')}.pdf`;
      let storageKey: string;
      try {
        storageKey = await this.fileStorage.save(pdfBuffer, 'documents', filename);
      } catch {
        storageKey = `documents/${filename}`;
      }

      const doc = this.applicationDocumentRepository.create({
        internshipId: internship.id,
        documentTypeId: dt.id,
        filePath: storageKey,
        originalFilename: `${dt.name}.pdf`,
        status: ApplicationDocumentStatus.ACCEPTED,
        versionNumber: 1,
      });
      await this.applicationDocumentRepository.save(doc);
    }
  }

  // 1.9 — Daily Logs (realistic diverse Turkish content)
  private async seedLogsForInternship(
    internship: InternshipEntity,
    count: number,
    student: UserEntity,
  ): Promise<void> {
    let currentDate = new Date(internship.startDate);
    let logsCreated = 0;

    while (logsCreated < count) {
      const dayOfWeek = currentDate.getUTCDay();
      // Skip weekends (Saturday: 6, Sunday: 0)
      if (dayOfWeek !== 0 && dayOfWeek !== 6) {
        const logDate = new Date(currentDate);
        let log = await this.dailyLogRepository.findOne({
          where: { internshipId: internship.id, logDate },
        });

        if (!log) {
          const contentIndex = (logsCreated + (student.studentNumber ? parseInt(student.studentNumber, 10) : 0)) % REALISTIC_LOGS.length;
          const content = REALISTIC_LOGS[contentIndex];
          log = this.dailyLogRepository.create({
            internshipId: internship.id,
            logDate,
            content,
            department: 'Mühendislik / Ar-Ge',
            revisionFlagged: false,
            revisionRequested: false,
          });

          // Attach a sample PDF for day 1
          if (logsCreated === 0) {
            const pdfBuf = createDemoPdf(`${student.firstName} ${student.lastName}`, 'Günlük Ek Raporu');
            try {
              log.attachmentStorageKey = await this.fileStorage.save(
                pdfBuf,
                'daily-logs',
                `${internship.id}_log_day_1.pdf`,
              );
            } catch {
              log.attachmentStorageKey = `daily-logs/${internship.id}_log_day_1.pdf`;
            }
          }

          await this.dailyLogRepository.save(log);
        }
        logsCreated++;
      }
      currentDate.setUTCDate(currentDate.getUTCDate() + 1);
    }
  }

  private async ensureEvaluationAndGrade(internship: InternshipEntity, academicId: string | null): Promise<void> {
    let evalRow = await this.evaluationRepository.findOne({ where: { internshipId: internship.id } });
    if (!evalRow) {
      evalRow = this.evaluationRepository.create({
        internshipId: internship.id,
        method: EvaluationMethod.DIGITAL,
        employerName: 'Mehmet Danışman',
        enteredBy: academicId,
        comments: 'Öğrencinin çalışma disiplini, teknik yetkinliği ve takım çalışmasına uyumu son derece başarılıdır.',
        grades: {
          attendance: { letter: 'A', score: 5 },
          effort: { letter: 'A', score: 5 },
          timeliness: { letter: 'A', score: 5 },
          conduct: { letter: 'A', score: 5 },
          teamwork: { letter: 'A', score: 5 },
          ethics: { letter: 'A', score: 5 },
          self_improvement: { letter: 'A', score: 5 },
        },
      });
      evalRow.submittedAt = new Date(internship.endDate.getTime() + 2 * 24 * 60 * 60 * 1000);
      await this.evaluationRepository.save(evalRow);
    }

    let gradeRow = await this.finalGradeRepository.findOne({ where: { internshipId: internship.id } });
    if (!gradeRow) {
      gradeRow = this.finalGradeRepository.create({
        internshipId: internship.id,
        employerScore: 100,
        academicScore: 95,
        finalScore: 98,
        letterGrade: 'AA',
      });
      await this.finalGradeRepository.save(gradeRow);
    }
  }

  // 1.11 — Notifications (5 rows)
  private async seedNotifications(users: Record<string, UserEntity>): Promise<void> {
    const notifications = [
      {
        recipientEmail: 'academic@example.com',
        recipientUserId: users['academic@example.com']?.id || null,
        subject: 'Yeni Staj Başvurusu Bildirimi',
        body: 'Ali Can tarafından yapılan staj başvurusu komisyon onayına iletilmiştir.',
        linkRoute: '/academic/applications',
      },
      {
        recipientEmail: 'student.se3@example.com',
        recipientUserId: users['student.se3@example.com']?.id || null,
        subject: 'Staj Başvurusu Revizyon Talebi',
        body: 'Staj başvurunuz için komisyon tarafından revizyon talep edildi: Evrakları kontrol ediniz.',
        linkRoute: '/student/internships',
      },
      {
        recipientEmail: 'staj.sorumlusu@4200000003.example',
        recipientUserId: null,
        subject: 'Stajyer Değerlendirme Formu Bağlantısı',
        body: 'Stajyer Buse Yılmaz için hazırlanan değerlendirme formunu doldurmak üzere bağlantıya tıklayınız.',
        linkRoute: '/employer-evaluation/demo',
      },
      {
        recipientEmail: 'student.c3@example.com',
        recipientUserId: users['student.c3@example.com']?.id || null,
        subject: 'Staj Değerlendirme Sonucunuz Açıklandı',
        body: 'Staj değerlendirmeniz tamamlanmış ve stajınız BAŞARILI (AA) olarak sonuçlandırılmıştır.',
        linkRoute: '/student/internships',
      },
      {
        recipientEmail: 'student.ai1@example.com',
        recipientUserId: users['student.ai1@example.com']?.id || null,
        subject: 'SGK İşe Giriş Bildirgesi Onayı',
        body: 'Stajınız için SGK işe giriş bildirgesi süreci başlatılmıştır.',
        linkRoute: '/student/internships',
      },
    ];

    for (const n of notifications) {
      const existing = await this.notificationRepository.findOne({
        where: { recipientEmail: n.recipientEmail, subject: n.subject },
      });
      if (!existing) {
        const outbox = this.notificationRepository.create({
          recipientEmail: n.recipientEmail,
          recipientUserId: n.recipientUserId,
          subject: n.subject,
          body: n.body,
          linkRoute: n.linkRoute,
          status: OutboxStatus.SENT,
          retryCount: 0,
        });
        await this.notificationRepository.save(outbox);
      }
    }
  }

  // 1.11 — Audit Logs (5 rows)
  private async seedAuditLogs(users: Record<string, UserEntity>): Promise<void> {
    const count = await this.auditLogRepository.count();
    if (count >= 5) return;

    const logs = [
      { user: users['admin@example.com'], method: 'POST', path: '/api/v1/departments', ip: '127.0.0.1', status: 201 },
      { user: users['academic@example.com'], method: 'PATCH', path: '/api/v1/academic/applications/approve', ip: '127.0.0.1', status: 200 },
      { user: users['admin_staff@example.com'], method: 'POST', path: '/api/v1/sgk/complete', ip: '127.0.0.1', status: 200 },
      { user: users['student@example.com'], method: 'GET', path: '/api/v1/student/profile', ip: '127.0.0.1', status: 200 },
      { user: users['student.c2@example.com'], method: 'POST', path: '/api/v1/daily-logs', ip: '127.0.0.1', status: 201 },
    ];

    for (const l of logs) {
      const entity = this.auditLogRepository.create({
        userId: l.user?.id || null,
        userRole: l.user?.role || 'SYSTEM',
        method: l.method,
        path: l.path,
        ipAddress: l.ip,
        statusCode: l.status,
      });
      await this.auditLogRepository.save(entity);
    }
  }

  private async seedAnnouncements(departments: Record<string, DepartmentEntity>): Promise<void> {
    const items = [
      {
        title: '2026-2027 Yaz Dönemi Staj Başvuruları Başladı',
        content: 'Tüm mühendislik bölümleri için 2026-2027 yaz dönemi zorunlu staj başvuru takvimi açılmıştır. Öğrencilerimizin takvimde belirtilen tarihlere kadar başvurularını tamamlamaları gerekmektedir.',
        departmentId: null,
        targetRoles: [UserRole.STUDENT, UserRole.ACADEMIC, UserRole.ADMINISTRATIVE, UserRole.ADMIN],
      },
      {
        title: 'Bilgisayar Mühendisliği Staj Yönergesi Güncellemesi',
        content: 'Bilgisayar Mühendisliği Bölümü öğrencileri için staj yönergesi ve kabul edilebilir firma faaliyet alanları güncellenmiştir.',
        departmentId: departments.bilgisayar?.id || null,
        targetRoles: [UserRole.STUDENT, UserRole.ACADEMIC],
      },
    ];

    for (const item of items) {
      const existing = await this.announcementRepository.findOne({
        where: { title: item.title },
      });
      if (!existing) {
        const entity = this.announcementRepository.create({
          title: item.title,
          content: item.content,
          departmentId: item.departmentId,
          targetRoles: item.targetRoles,
        });
        await this.announcementRepository.save(entity);
      }
    }
  }
}
