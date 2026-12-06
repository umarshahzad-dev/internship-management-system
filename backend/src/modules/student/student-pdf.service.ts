import { Injectable } from '@nestjs/common';
import { GenerateApplicationFormUseCase } from '../../application/use-cases/internship/generate-application-form.use-case';
import { GenerateStajDefteriUseCase } from '../../application/use-cases/daily-log/generate-staj-defteri.use-case';
import { GenerateSicilFisiUseCase } from '../../application/use-cases/internship/generate-sicil-fisi.use-case';
import { GenerateZorunluStajBelgesiUseCase } from '../../application/use-cases/internship/generate-zorunlu-staj-belgesi.use-case';

@Injectable()
export class StudentPdfService {
  constructor(
    private readonly generateApplicationFormUseCase: GenerateApplicationFormUseCase,
    private readonly generateStajDefteriUseCase: GenerateStajDefteriUseCase,
    private readonly generateSicilFisiUseCase: GenerateSicilFisiUseCase,
    private readonly generateZorunluStajBelgesiUseCase: GenerateZorunluStajBelgesiUseCase,
  ) {}

  generateApplicationForm(internshipId: string, studentId: string) {
    return this.generateApplicationFormUseCase.execute(internshipId, studentId, 'STUDENT');
  }

  generateLogbook(internshipId: string, studentId: string) {
    return this.generateStajDefteriUseCase.execute(internshipId, studentId, 'STUDENT');
  }

  generateSicilFisi(internshipId: string, studentId: string) {
    return this.generateSicilFisiUseCase.execute(internshipId, studentId, 'STUDENT');
  }

  generateMandatoryLetter(studentId: string, companyName?: string) {
    return this.generateZorunluStajBelgesiUseCase.execute(
      studentId,
      { role: 'STUDENT' },
      companyName,
    );
  }

  generatePreApplicationMandatoryLetter(studentId: string) {
    return this.generateZorunluStajBelgesiUseCase.execute(
      studentId,
      { role: 'STUDENT' },
      '...........................................',
    );
  }
}
