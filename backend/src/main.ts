import { NestFactory } from '@nestjs/core';
import { ValidationPipe, RequestMethod } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import helmet from 'helmet';
import { AppModule } from './app.module';
import cookieParser from 'cookie-parser';
import { json, urlencoded } from 'express';
import type { NextFunction, Request, Response } from 'express';
import { GlobalExceptionFilter } from './common/filters/global-exception.filter';
import { trimRequestStrings } from './common/utils/trim-request-strings';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const configService = app.get(ConfigService);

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
