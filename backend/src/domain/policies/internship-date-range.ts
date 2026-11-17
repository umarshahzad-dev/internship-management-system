import { DomainException } from '../../common/exceptions/domain.exception';

export function assertEndDateAfterStartDate(start: Date, end: Date): void {
  if (start >= end) {
    throw new DomainException(
      'VALIDATION_ERROR',
      'Bitiş tarihi başlangıç tarihinden sonra olmalıdır',
      400,
    );
  }
}
