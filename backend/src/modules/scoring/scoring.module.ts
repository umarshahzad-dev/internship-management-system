import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { InternshipModule } from '../internship/internship.module';
import { ScoringController } from './scoring.controller';
import { EnterAcademicScoreUseCase } from '../../application/use-cases/scoring/enter-academic-score.use-case';
import { GetFinalGradeUseCase } from '../../application/use-cases/scoring/get-final-grade.use-case';
import { FinalGradeEntity } from '../../infrastructure/database/entities/final-grade.entity';
import { FinalGradeRepository } from '../../infrastructure/repositories/final-grade.repository';
import { IFinalGradeRepository } from '../../application/ports/final-grade.repository.port';
import { IAcademicScoringPersistence } from '../../application/ports/academic-scoring-persistence.port';
import { TypeOrmAcademicScoringPersistence } from '../../infrastructure/repositories/typeorm-academic-scoring-persistence';
import { IInternshipRepository } from '../../application/ports/internship.repository.port';
import { IInternshipStatusHistoryRepository } from '../../application/ports/internship-status-history.repository.port';
import { IEmployerEvaluationRepository } from '../../application/ports/employer-evaluation.repository.port';
import { IDateProvider } from '../../application/ports/date-provider.port';
import { RolesGuard } from '../user/guards/roles.guard';

@Module({
  imports: [
    AuthModule,
    InternshipModule,
    TypeOrmModule.forFeature([FinalGradeEntity]),
  ],
  controllers: [ScoringController],
  providers: [
    { provide: IFinalGradeRepository, useClass: FinalGradeRepository },
    { provide: IAcademicScoringPersistence, useClass: TypeOrmAcademicScoringPersistence },
    {
      provide: EnterAcademicScoreUseCase,
      useFactory: (
        internships: IInternshipRepository,
        history: IInternshipStatusHistoryRepository,
        evaluations: IEmployerEvaluationRepository,
        grades: IFinalGradeRepository,
        dates: IDateProvider,
        persistence: IAcademicScoringPersistence,
      ) => new EnterAcademicScoreUseCase(internships, history, evaluations, grades, dates, persistence),
      inject: [
        IInternshipRepository,
        IInternshipStatusHistoryRepository,
        IEmployerEvaluationRepository,
        IFinalGradeRepository,
        IDateProvider,
        IAcademicScoringPersistence,
      ],
    },
    {
      provide: GetFinalGradeUseCase,
      useFactory: (grades: IFinalGradeRepository, internships: IInternshipRepository) =>
        new GetFinalGradeUseCase(grades, internships),
      inject: [IFinalGradeRepository, IInternshipRepository],
    },
    RolesGuard,
  ],
  exports: [IFinalGradeRepository],
})
export class ScoringModule {}
