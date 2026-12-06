import { Controller, Get } from '@nestjs/common';
import { AppService, ReadinessStatus } from './app.service';
import { Public } from './common/decorators/public.decorator';

@Public()
@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get('health')
  getHealth(): { status: 'ok'; timestamp: string } {
    return this.appService.getHealth();
  }

  @Get('ready')
  async getReadiness(): Promise<ReadinessStatus> {
    return this.appService.getReadiness();
  }

  @Get('db-health')
  async getDatabaseHealth(): Promise<{ status: string; dbTime: string }> {
    return this.appService.getDatabaseHealth();
  }
}
