import { Global, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { IApplicationLogger } from '../../application/ports/application-logger.port';
import { IConfigProvider } from '../../application/ports/config-provider.port';
import { IDateProvider } from '../../application/ports/date-provider.port';
import { IPdfCompiler } from '../../application/ports/pdf-compiler.port';
import { EnvConfigProvider } from '../services/env-config-provider.service';
import { NestApplicationLogger } from '../services/nest-application-logger.service';
import { SystemDateProvider } from '../services/system-date-provider.service';
import { TypstCompilerService } from '../services/typst-compiler.service';

@Global()
@Module({
  imports: [ConfigModule],
  providers: [
    { provide: IDateProvider, useClass: SystemDateProvider },
    { provide: IConfigProvider, useClass: EnvConfigProvider },
    { provide: IApplicationLogger, useClass: NestApplicationLogger },
    { provide: IPdfCompiler, useClass: TypstCompilerService },
  ],
  exports: [IDateProvider, IConfigProvider, IApplicationLogger, IPdfCompiler],
})
export class PlatformModule {}
