import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { StudentFileController } from './student-file.controller';
import { GetStudentFileUseCase } from '../../application/use-cases/student-file/get-student-file.use-case';
import {
  STUDENT_FILE_READER,
  type StudentFileReaderPort,
} from '../../application/ports/student-file-reader.port';
import { TypeOrmStudentFileReader } from '../../infrastructure/repositories/typeorm-student-file-reader';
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
  providers: [
    { provide: STUDENT_FILE_READER, useClass: TypeOrmStudentFileReader },
    {
      provide: GetStudentFileUseCase,
      useFactory: (reader: StudentFileReaderPort) => new GetStudentFileUseCase(reader),
      inject: [STUDENT_FILE_READER],
    },
  ],
})
export class StudentFileModule {}
