import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Req,
  UploadedFile,
  UseGuards,
  UseInterceptors,
  Query,
  Res,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { csvUploadOptions, imageUploadOptions } from '../../common/files/upload-options';
import { AuthGuard, AuthenticatedRequest } from '../auth/guards/auth.guard';
import { CsrfGuard } from '../auth/guards/csrf.guard';
import { RolesGuard } from './guards/roles.guard';
import { Roles } from './decorators/roles.decorator';
import { ListUsersUseCase } from '../../application/use-cases/user/list-users.use-case';
import { CreateUserUseCase } from '../../application/use-cases/user/create-user.use-case';
import { GetUserUseCase } from '../../application/use-cases/user/get-user.use-case';
import { UpdateUserUseCase } from '../../application/use-cases/user/update-user.use-case';
import { ImportUsersUseCase } from '../../application/use-cases/user/import-users.use-case';
import { UploadProfilePhotoUseCase } from '../../application/use-cases/user/upload-profile-photo.use-case';
import * as path from 'path';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { UpdateOwnProfileDto } from './dto/update-own-profile.dto';
import { UserRole } from '../../domain/value-objects/role.vo';
import { DomainException } from '../../common/exceptions/domain.exception';
import { IFileStorage } from '../../application/ports/file-storage.port';

@Controller('users')
@UseGuards(AuthGuard)
export class UserController {
  constructor(
    private readonly listUsersUseCase: ListUsersUseCase,
    private readonly createUserUseCase: CreateUserUseCase,
    private readonly getUserUseCase: GetUserUseCase,
    private readonly updateUserUseCase: UpdateUserUseCase,
    private readonly importUsersUseCase: ImportUsersUseCase,
    private readonly uploadProfilePhotoUseCase: UploadProfilePhotoUseCase, // <-- added
    private readonly fileStorage: IFileStorage,
  ) {}

  @Get()
  @Roles(UserRole.ADMIN)
  @UseGuards(RolesGuard)
  async list(@Query('search') search?: string, @Query('role') role?: string, @Query('departmentId') departmentId?: string, @Query('sortBy') sortBy?: string, @Query('sortDir') sortDir?: string, @Query('page') page?: string, @Query('pageSize') pageSize?: string) {
    return this.listUsersUseCase.execute({ search, role, departmentId, sortBy, sortDir, page: Number(page) || 1, pageSize: Number(pageSize) || 20 });
  }

  @Get('template-csv')
  @Roles(UserRole.ADMIN)
  @UseGuards(RolesGuard)
  templateCsv(@Res() res: import('express').Response) {
    const csv = '\uFEFFAd,Soyad,E-posta,Rol,Bölüm,Öğrenci Numarası\nÖrnek,Öğrenci,ogrenci@example.com,STUDENT,Bilgisayar Mühendisliği,20260001\n';
    res.set({ 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="kullanici_sablonu.csv"' });
    res.send(csv);
  }

  @Post()
  @Roles(UserRole.ADMIN)
  @UseGuards(RolesGuard, CsrfGuard)
  async create(@Body() dto: CreateUserDto) {
    return this.createUserUseCase.execute({
      email: dto.email,
      password: dto.password,
      role: dto.role,
      firstName: dto.firstName,
      lastName: dto.lastName,
      studentNumber: dto.studentNumber,
      departmentId: dto.departmentId,
      tcKimlik: dto.tcKimlik,
    });
  }

  @Post('import')
  @Roles(UserRole.ADMIN)
  @UseGuards(RolesGuard, CsrfGuard)
  @UseInterceptors(FileInterceptor('file', csvUploadOptions))
  async importUsers(@UploadedFile() file: Express.Multer.File) {
    if (!file) {
      throw new DomainException('VALIDATION_ERROR', 'File is required');
    }
    return this.importUsersUseCase.execute(file.buffer);
  }

  @Patch('me')
  @UseGuards(CsrfGuard)
  async updateOwnProfile(
    @Body() dto: UpdateOwnProfileDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.updateUserUseCase.execute({
      userId: req.user!.id,
      phone: dto.phone,
      address: dto.address,
    });
  }

  @Post('me/photo')
  @Roles(UserRole.STUDENT, UserRole.ACADEMIC, UserRole.ADMINISTRATIVE, UserRole.ADMIN)
  @UseGuards(RolesGuard, CsrfGuard)
  @UseInterceptors(FileInterceptor('file', imageUploadOptions))
  async uploadPhoto(
    @UploadedFile() file: Express.Multer.File,
    @Req() req: AuthenticatedRequest,
  ) {
    if (!file) {
      throw new DomainException('VALIDATION_ERROR', 'File is required');
    }
    return this.uploadProfilePhotoUseCase.execute(req.user!.id, {
      originalname: file.originalname,
      mimetype: file.mimetype,
      buffer: file.buffer,
    });
  }

  @Get('me/photo')
  async getMyPhoto(@Req() req: AuthenticatedRequest, @Res() res: import('express').Response) {
    return this.serveUserPhoto(req.user!.id, req, res);
  }

  @Get(':id/photo')
  async getUserPhoto(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Req() req: AuthenticatedRequest,
    @Res() res: import('express').Response,
  ) {
    return this.serveUserPhoto(id, req, res);
  }

  private async serveUserPhoto(
    userId: string,
    req: AuthenticatedRequest,
    res: import('express').Response,
  ) {
    const user = await this.getUserUseCase.executeForPhoto({
      userId,
      currentUserId: req.user!.id,
      currentUserRole: req.user!.role,
      currentUserDepartmentId: req.user!.departmentId,
    });
    if (!user.profilePhotoPath) {
      throw new DomainException('NOT_FOUND', 'Profil fotoğrafı bulunamadı');
    }
    try {
      const buffer = await this.fileStorage.get(user.profilePhotoPath);
      const ext = path.extname(user.profilePhotoPath).toLowerCase();
      const mime = ext === '.png' ? 'image/png' : 'image/jpeg';
      res.setHeader('Content-Type', mime);
      res.setHeader('Cache-Control', 'private, max-age=3600');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.send(buffer);
    } catch (err) {
      if (
        (err instanceof DomainException && err.code === 'NOT_FOUND') ||
        (err as NodeJS.ErrnoException | null)?.code === 'ENOENT'
      ) {
        throw new DomainException('NOT_FOUND', 'Profil fotoğrafı dosyası bulunamadı');
      }
      throw err;
    }
  }

  @Get(':id')
  async getById(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.getUserUseCase.execute({
      userId: id,
      currentUserId: req.user!.id,
      currentUserRole: req.user!.role,
    });
  }

  @Patch(':id')
  @Roles(UserRole.ADMIN)
  @UseGuards(RolesGuard, CsrfGuard)
  async update(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateUserDto,
    @Req() req: AuthenticatedRequest,
  ) {
    if (id === req.user!.id && dto.isActive === false) throw new DomainException('FORBIDDEN', 'You cannot deactivate your own account');
    return this.updateUserUseCase.execute({
      userId: id,
      firstName: dto.firstName,
      lastName: dto.lastName,
      role: dto.role,
      isActive: dto.isActive,
      studentNumber: dto.studentNumber,
      departmentId: dto.departmentId,
      tcKimlik: dto.tcKimlik,
    });
  }
}
