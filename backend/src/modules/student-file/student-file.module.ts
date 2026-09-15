import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { StudentFileController } from './student-file.controller';
import { GetStudentFileUseCase } from '../../application/use-cases/student-file/get-student-file.use-case';
import { UserEntity } from '../../infrastructure/database/entities/user.entity';
import { DepartmentEntity } from '../../infrastructure/database/entities/department.entity';
import { InternshipEntity } from '../../infrastructure/database/entities/internship.entity';
import { ApplicationDocumentEntity } from '../../infrastructure/database/entities/application-document.entity';
import { InternshipStatusHistoryEntity } from '../../infrastructure/database/entities/internship-status-history.entity';
import { SgkTrackingEntity } from '../../infrastructure/database/entities/sgk-tracking.entity';
import { EmployerEvaluationEntity } from '../../infrastructure/database/entities/employer-evaluation.entity';
import { FinalGradeEntity } from '../../infrastructure/database/entities/final-grade.entity';

@Module({
  imports: [
    AuthModule,
    TypeOrmModule.forFeature([
      UserEntity,
      DepartmentEntity,
      InternshipEntity,
      ApplicationDocumentEntity,
      InternshipStatusHistoryEntity,
      SgkTrackingEntity,
      EmployerEvaluationEntity,
      FinalGradeEntity,
    ]),
  ],
  controllers: [StudentFileController],
  providers: [GetStudentFileUseCase],
})
export class StudentFileModule {}
