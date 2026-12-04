import { Injectable } from '@nestjs/common';
import { ResendEmployerEvaluationLinkUseCase } from '../../application/use-cases/employer-evaluation/resend-employer-evaluation-link.use-case';

@Injectable()
export class AcademicEmployerLinkService {
  constructor(
    private readonly resendEmployerEvaluationLinkUseCase: ResendEmployerEvaluationLinkUseCase,
  ) {}

  async resendEmployerLink(
    id: string,
    departmentId: string,
  ): Promise<{ success: boolean; message: string }> {
    await this.resendEmployerEvaluationLinkUseCase.execute({
      internshipId: id,
      actor: { role: 'ACADEMIC', departmentId },
    });

    return {
      success: true,
      message: 'İşveren değerlendirme bağlantısı başarıyla yeniden gönderildi.',
    };
  }
}
