import { Injectable, Logger } from '@nestjs/common';
import { IApplicationLogger } from '../../application/ports/application-logger.port';

@Injectable()
export class NestApplicationLogger extends IApplicationLogger {
  log(context: string, message: string): void {
    new Logger(context).log(message);
  }

  warn(context: string, message: string): void {
    new Logger(context).warn(message);
  }

  error(context: string, message: string, trace?: unknown): void {
    new Logger(context).error(message, trace as string);
  }
}
