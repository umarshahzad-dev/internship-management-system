import {
  Controller,
  Get,
  Post,
  Patch,
  Put,
  Delete,
  Body,
  Param,
  Req,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ManageSystemConfigUseCase } from '../../application/use-cases/system-config/manage-system-config.use-case';
import { AuthGuard, AuthenticatedRequest } from '../auth/guards/auth.guard';
import { RolesGuard } from '../user/guards/roles.guard';
import { Roles } from '../user/decorators/roles.decorator';
import { UserRole } from '../../domain/value-objects/role.vo';
import { UpdateSystemConfigDto } from './dto/update-system-config.dto';
import { UpsertSystemConfigOverrideDto } from './dto/upsert-system-config-override.dto';
import { CreateSystemConfigDto } from './dto/create-system-config.dto';
import { CsrfGuard } from '../auth/guards/csrf.guard';
import { Public } from '../../common/decorators/public.decorator';
import { ResolveConfigValueUseCase } from '../../application/use-cases/system-config/resolve-config-value.use-case';

@Controller('system-configs')
export class SystemConfigController {
  constructor(private readonly manageUseCase: ManageSystemConfigUseCase, private readonly resolveUseCase: ResolveConfigValueUseCase) {}

  /** Returns global settings with effective department overrides for Admin users. */
  @Get('resolved')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  async resolved(@Query('departmentId') departmentId?: string) { return this.resolveUseCase.execute(departmentId); }

  /** Creates or updates a department-specific setting override. */
  @Put('override')
  @UseGuards(AuthGuard, RolesGuard, CsrfGuard)
  @Roles(UserRole.ADMIN)
  async putOverride(@Body() body: UpsertSystemConfigOverrideDto) {
    return this.resolveUseCase.override(body.departmentId, body.key, body.value);
  }

  /** Removes a department-specific override and restores the global value. */
  @Delete('override')
  @UseGuards(AuthGuard, RolesGuard, CsrfGuard)
  @Roles(UserRole.ADMIN)
  async deleteOverride(@Query('departmentId') departmentId: string, @Query('key') key: string) { await this.resolveUseCase.remove(departmentId, key); return { success: true }; }

  @Public()
  @Get('public')
  async getPublicConfigs() {
    return this.manageUseCase.getAllConfigs();
  }

  @Get('admin')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  async getAdminConfigs(@Req() req: AuthenticatedRequest, @Query('search') search?: string, @Query('page') page?: string, @Query('pageSize') pageSize?: string, @Query('sortBy') sortBy?: string, @Query('sortDir') sortDir?: string) {
    if (this.manageUseCase.listAdminConfigsPaginated) {
      return this.manageUseCase.listAdminConfigsPaginated(req.user!.role, {
        search,
        sortBy,
        sortDir,
        page,
        pageSize,
      });
    }
    const sorted = await this.manageUseCase.listAdminConfigs(req.user!.role, {
      search,
      sortBy,
      sortDir,
    });
    const pageNum = Math.max(1, Number.parseInt(page ?? '1', 10) || 1);
    const sizeNum = Math.min(100, Math.max(1, Number.parseInt(pageSize ?? '20', 10) || 20));
    return {
      items: sorted.slice((pageNum - 1) * sizeNum, pageNum * sizeNum),
      page: pageNum,
      pageSize: sizeNum,
      total: sorted.length,
    };
  }

  @Patch(':key')
  @UseGuards(AuthGuard, RolesGuard, CsrfGuard)
  @Roles(UserRole.ADMIN)
  async updateConfig(
    @Param('key') key: string,
    @Body() dto: UpdateSystemConfigDto,
    @Req() req: AuthenticatedRequest,
  ) {
    await this.manageUseCase.updateConfig(key, dto.value, req.user!.role);
    return { success: true, key, value: dto.value };
  }

  @Post()
  @UseGuards(AuthGuard, RolesGuard, CsrfGuard)
  @Roles(UserRole.ADMIN)
  async createConfig(
    @Body() body: CreateSystemConfigDto,
    @Req() req: AuthenticatedRequest,
  ) {
    await this.manageUseCase.createConfig(
      body.key,
      body.value,
      body.description || body.key,
      body.isPublic ?? true,
      req.user!.role,
    );
    return { success: true, key: body.key, value: body.value };
  }
}
