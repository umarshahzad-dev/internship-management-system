import { CriterionGrade } from '../../../domain/entities/employer-evaluation.entity';
import { DomainException } from '../../../common/exceptions/domain.exception';

export function parseEvaluationGrades(
  rawGrades: Record<string, string>,
): Record<string, CriterionGrade> {
  const criteria = [
    'attendance',
    'effort',
    'timeliness',
    'conduct',
    'teamwork',
    'ethics',
    'self_improvement',
  ];
  const grades: Record<string, CriterionGrade> = {};
  for (const criterion of criteria) {
    const letter = rawGrades[criterion];
    if (!letter) {
      throw new DomainException(
        'VALIDATION_ERROR',
        `Missing grade for ${criterion}`,
        400,
      );
    }
    const score = letterToScore(letter);
    grades[criterion] = { letter, score };
  }
  return grades;
}

function letterToScore(letter: string): number {
  const map: Record<string, number> = { A: 5, B: 4, C: 3, D: 2, E: 1 };
  const score = map[letter.toUpperCase()];
  if (score === undefined) {
    throw new DomainException(
      'VALIDATION_ERROR',
      `Invalid grade letter: ${letter}`,
      400,
    );
  }
  return score;
}
