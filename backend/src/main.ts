import { NestFactory } from '@nestjs/core';
import { ValidationPipe, RequestMethod } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import helmet from 'helmet';
import { AppModule } from './app.module';
import cookieParser from 'cookie-parser';
import { json, urlencoded } from 'express';
import type { NextFunction, Request, Response } from 'express';
import { IApplicationLogger } from './application/ports/application-logger.port';
import { GlobalExceptionFilter } from './common/filters/global-exception.filter';
import { trimRequestStrings } from './common/utils/trim-request-strings';
import { resolveStorageDriver } from './infrastructure/storage/storage.module';

function isPlaceholderSecret(value: string | undefined): boolean {
  if (!value) return true;
  const trimmed = value.trim();
  return (
    trimmed.length === 0 ||
    trimmed.startsWith('change-me') ||
    trimmed.startsWith('REPLACE_WITH')
  );
}

function validateProductionConfig(configService: ConfigService): void {
  const jwtSecret = configService.get<string>('JWT_SECRET')?.trim();
  if (isPlaceholderSecret(jwtSecret) || (jwtSecret?.length ?? 0) < 32) {
    throw new Error('JWT_SECRET must be at least 32 characters and not a placeholder in production');
  }

  const dbPassword = configService.get<string>('DB_PASSWORD')?.trim();
  if (isPlaceholderSecret(dbPassword) || dbPassword === 'postgres') {
    throw new Error('DB_PASSWORD must be set to a non-default secret in production');
  }

  const frontendUrls = configService.get<string>('FRONTEND_URLS')?.trim();
  if (!frontendUrls) {
    throw new Error('FRONTEND_URLS must be explicitly configured in production');
  }

  const storageDriver = resolveStorageDriver({
    STORAGE_DRIVER: configService.get<string>('STORAGE_DRIVER'),
  });
  if (storageDriver === 'minio') {
    const minioAccess = configService.get<string>('MINIO_ACCESS_KEY')?.trim();
    const minioSecret = configService.get<string>('MINIO_SECRET_KEY')?.trim();
    if (isPlaceholderSecret(minioAccess) || isPlaceholderSecret(minioSecret)) {
      throw new Error('MINIO_ACCESS_KEY and MINIO_SECRET_KEY must be set to non-placeholder values in production');
    }
  }
}

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const configService = app.get(ConfigService);
  if (process.env.NODE_ENV === 'production') {
    validateProductionConfig(configService);
  }
  const trustProxy = configService.get<string>('TRUST_PROXY');
  if (trustProxy !== undefined && trustProxy.trim() !== '') {
    const normalized = trustProxy.trim();
    const parsed =
      normalized === 'true'
        ? true
        : normalized === 'false'
          ? false
          : /^\d+$/.test(normalized)
            ? Number(normalized)
            : normalized;
    app.getHttpAdapter().getInstance().set('trust proxy', parsed);
  }

  app.use(json({ limit: '10mb' }));
  app.use(urlencoded({ limit: '10mb', extended: true }));
  app.use((req: Request, _res: Response, next: NextFunction) => {
    if (req.body && typeof req.body === 'object') {
      trimRequestStrings(req.body);
    }
    next();
  });
  app.use(cookieParser());
  app.use(helmet());

  app.setGlobalPrefix('api/v1', {
    exclude: [
      { path: 'employer-evaluation/validate', method: RequestMethod.GET },
      {
        path: 'employer-evaluation/daily-logs',
        method: RequestMethod.GET,
      },
      {
        path: 'employer-evaluation/daily-logs/:id/attachment',
        method: RequestMethod.GET,
      },
      { path: 'employer-evaluation/submit', method: RequestMethod.POST },
      {
        path: 'public/internship/employer-approve',
        method: RequestMethod.POST,
      },
      { path: 'public/internship/:id/verify', method: RequestMethod.GET },
      {
        path: 'public/internship/student/:id/verify',
        method: RequestMethod.GET,
      },
    ],
  });


  const corsOrigins = configService
    .get<string>('FRONTEND_URLS', 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim());

  app.enableCors({
    origin: corsOrigins,
    credentials: true,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  app.useGlobalFilters(new GlobalExceptionFilter(app.get(IApplicationLogger)));
  app.enableShutdownHooks();

  await app.listen(process.env.PORT ?? 3000);
}
void bootstrap();
