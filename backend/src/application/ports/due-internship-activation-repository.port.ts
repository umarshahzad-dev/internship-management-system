export abstract class IDueInternshipActivationRepository {
  abstract activateDueInternships(
    now: Date,
    studentId?: string,
  ): Promise<string[]>;
}
