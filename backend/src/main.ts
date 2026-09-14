import { NestFactory } from '@nestjs/core';
import { ValidationPipe, RequestMethod } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import helmet from 'helmet';
import { AppModule } from './app.module';
import cookieParser from 'cookie-parser';
import { json, urlencoded } from 'express';
import { GlobalExceptionFilter } from './common/filters/global-exception.filter';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const configService = app.get(ConfigService);

  function trimStrings(obj: any, keyName?: string): any {
    if (obj === null || obj === undefined) return obj;
    if (
      keyName === 'password' ||
      keyName === 'currentPassword' ||
      keyName === 'newPassword' ||
      keyName === 'confirmPassword'
    ) {
      return obj;
    }
    if (typeof obj === 'string') return obj.trim();
    if (Array.isArray(obj)) return obj.map((item) => trimStrings(item, keyName));
    if (typeof obj === 'object') {
      for (const key of Object.keys(obj)) {
        obj[key] = trimStrings(obj[key], key);
      }
      return obj;
    }
    return obj;
  }

  app.use(json({ limit: '10mb' }));
  app.use(urlencoded({ limit: '10mb', extended: true }));
  app.use((req: any, _res: any, next: any) => {
    if (req.body && typeof req.body === 'object') {
      trimStrings(req.body);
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

  app.useGlobalFilters(new GlobalExceptionFilter());

  if (
    process.env.NODE_ENV === 'production' &&
    !configService.get<string>('JWT_SECRET')
  ) {
    throw new Error('JWT_SECRET must be set in production');
  }

  await app.listen(process.env.PORT ?? 3000);
}
void bootstrap();
