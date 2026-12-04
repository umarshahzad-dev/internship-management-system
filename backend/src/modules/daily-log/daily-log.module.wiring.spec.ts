import { MODULE_METADATA } from '@nestjs/common/constants'
import type { Provider } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { getRepositoryToken } from '@nestjs/typeorm'
import { Test } from '@nestjs/testing'
import { describe, expect, it } from 'vitest'
import { ICompanyRepository } from '../../application/ports/company.repository.port'
import { IConfigProvider } from '../../application/ports/config-provider.port'
import { IDateProvider } from '../../application/ports/date-provider.port'
import { IDailyLogRepository } from '../../application/ports/daily-log.repository.port'
import { IDepartmentRepository } from '../../application/ports/department.repository.port'
import { IEmployerEvaluationRepository } from '../../application/ports/employer-evaluation.repository.port'
import { IFileStorage } from '../../application/ports/file-storage.port'
import { IInternshipRepository } from '../../application/ports/internship.repository.port'
import { IPdfCompiler } from '../../application/ports/pdf-compiler.port'
import { IQrCodeGenerator } from '../../application/ports/qr-code-generator.port'
import { IUserRepository } from '../../application/ports/user.repository.port'
import { CreateDailyLogUseCase } from '../../application/use-cases/daily-log/create-daily-log.use-case'
import { GenerateStajDefteriUseCase } from '../../application/use-cases/daily-log/generate-staj-defteri.use-case'
import { ListDailyLogsUseCase } from '../../application/use-cases/daily-log/list-daily-logs.use-case'
import { UpdateDailyLogUseCase } from '../../application/use-cases/daily-log/update-daily-log.use-case'
import { DownloadDailyLogAttachmentUseCase } from '../../application/use-cases/daily-log/download-daily-log-attachment.use-case'
import { DailyLogEntity } from '../../infrastructure/database/entities/daily-log.entity'
import { DailyLogRepository } from '../../infrastructure/repositories/daily-log.repository'
import { EnvConfigProvider } from '../../infrastructure/services/env-config-provider.service'
import { PlatformModule } from '../../infrastructure/platform/platform.module'
import { StorageModule } from '../../infrastructure/storage/storage.module'
import { QrCodeService } from '../../infrastructure/services/qr-code.service'
import { SystemDateProvider } from '../../infrastructure/services/system-date-provider.service'
import { TypstCompilerService } from '../../infrastructure/services/typst-compiler.service'
import { RolesGuard } from '../user/guards/roles.guard'
import { DailyLogModule } from './daily-log.module'
import { InternshipModule } from '../internship/internship.module'
import { EmployerEvaluationModule } from '../employer-evaluation/employer-evaluation.module'

describe('DailyLogModule provider wiring', () => {
  it('resolves evaluation persistence from InternshipModule directly', () => {
    const imports = Reflect.getMetadata(MODULE_METADATA.IMPORTS, DailyLogModule) as unknown[]

    expect(imports).toContain(InternshipModule)
    expect(imports).not.toContain(EmployerEvaluationModule)
  })

  it('resolves PDF-related ports and all daily-log use cases', async () => {
    const imports = Reflect.getMetadata(MODULE_METADATA.IMPORTS, DailyLogModule) as unknown[]
    const providers = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, DailyLogModule) as Provider[]
    const storageBinding = providers.find(
      (provider) => typeof provider === 'object' && 'provide' in provider && provider.provide === IFileStorage,
    )
    const testingModule = await Test.createTestingModule({
      imports: [PlatformModule, StorageModule],
      providers: [
        ...providers.filter((provider) => provider !== RolesGuard),
        { provide: getRepositoryToken(DailyLogEntity), useValue: {} },
        { provide: ConfigService, useValue: { get: () => undefined } },
        { provide: IInternshipRepository, useValue: {} },
        { provide: IUserRepository, useValue: {} },
        { provide: ICompanyRepository, useValue: {} },
        { provide: IDepartmentRepository, useValue: {} },
        { provide: IEmployerEvaluationRepository, useValue: {} },
      ],
    })
      .overrideProvider(IFileStorage)
      .useValue({})
      .compile()

    expect(imports).toContain(StorageModule)
    expect(storageBinding).toBeUndefined()
    expect(testingModule.get(IDailyLogRepository)).toBeInstanceOf(DailyLogRepository)
    expect(testingModule.get(IPdfCompiler)).toBeInstanceOf(TypstCompilerService)
    expect(testingModule.get(IQrCodeGenerator)).toBeInstanceOf(QrCodeService)
    expect(testingModule.get(IDateProvider)).toBeInstanceOf(SystemDateProvider)
    expect(testingModule.get(IConfigProvider)).toBeInstanceOf(EnvConfigProvider)
    expect(testingModule.get(CreateDailyLogUseCase)).toBeInstanceOf(CreateDailyLogUseCase)
    expect(testingModule.get(ListDailyLogsUseCase)).toBeInstanceOf(ListDailyLogsUseCase)
    expect(testingModule.get(UpdateDailyLogUseCase)).toBeInstanceOf(UpdateDailyLogUseCase)
    expect(testingModule.get(DownloadDailyLogAttachmentUseCase)).toBeInstanceOf(
      DownloadDailyLogAttachmentUseCase,
    )
    expect(testingModule.get(GenerateStajDefteriUseCase)).toBeInstanceOf(
      GenerateStajDefteriUseCase,
    )

    await testingModule.close()
  })
})
