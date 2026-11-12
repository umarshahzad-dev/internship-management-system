import { Injectable, Logger } from '@nestjs/common';
import { IApplicationLogger } from '../../application/ports/application-logger.port';

@Injectable()
export class NestApplicationLogger extends IApplicationLogger {
  log(context: string, message: string): void {
    new Logger(context).log(message);
  }
}
