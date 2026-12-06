import { DomainException } from '../../../common/exceptions/domain.exception';
import { IReportRepository, InternshipSummary } from '../../ports/report.repository.port';

export class GetInternshipSummaryUseCase {
  constructor(private readonly reportRepository: IReportRepository) {}

  execute(role: string): Promise<InternshipSummary> {
    if (role !== 'ADMIN') throw new DomainException('FORBIDDEN', 'Only administrators can view global statistics');
    return this.reportRepository.getInternshipSummary();
  }
}
