import { IDateProvider } from '../../ports/date-provider.port';
import { IDueInternshipActivationRepository } from '../../ports/due-internship-activation-repository.port';

export class ActivateDueInternshipsUseCase {
  constructor(
    private readonly activationRepository: IDueInternshipActivationRepository,
    private readonly dateProvider: IDateProvider,
  ) {}

  async execute(studentId?: string): Promise<string[]> {
    const now = this.dateProvider.now();
    return this.activationRepository.activateDueInternships(now, studentId);
  }
}
