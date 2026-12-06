import { Injectable } from '@nestjs/common';
import { ResendEmployerEvaluationLinkUseCase } from '../../application/use-cases/employer-evaluation/resend-employer-evaluation-link.use-case';

@Injectable()
export class StudentEmployerLinkService {
  constructor(
    private readonly resendEmployerEvaluationLinkUseCase: ResendEmployerEvaluationLinkUseCase,
  ) {}

  async resendEmployerLink(internshipId: string, studentId: string) {
    const result = await this.resendEmployerEvaluationLinkUseCase.execute({
      internshipId,
      actor: { role: 'STUDENT', studentId },
    });

    return { success: true, expiresAt: result.expiresAt };
  }
}
