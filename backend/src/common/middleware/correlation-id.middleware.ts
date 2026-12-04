import { Injectable, NestMiddleware } from '@nestjs/common';
import { NextFunction, Request, Response } from 'express';
import {
  resolveCorrelationId,
  runWithRequestContext,
} from '../observability/request-context';

export type CorrelatedRequest = Request & { id?: string };

@Injectable()
export class CorrelationIdMiddleware implements NestMiddleware {
  use(req: CorrelatedRequest, res: Response, next: NextFunction): void {
    const correlationId = resolveCorrelationId(
      req.headers['x-correlation-id'],
      req.headers['x-request-id'],
      req.id,
    );

    req.id = correlationId;
    res.setHeader('X-Correlation-Id', correlationId);
    res.setHeader('X-Request-Id', correlationId);

    runWithRequestContext({ correlationId }, () => {
      next();
    });
  }
}
