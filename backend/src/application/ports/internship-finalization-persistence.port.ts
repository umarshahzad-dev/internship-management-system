export interface PersistInternshipFinalizationInput {
  internshipId: string;
  userId: string;
  now: Date;
}

export abstract class IInternshipFinalizationPersistence {
  abstract finalize(input: PersistInternshipFinalizationInput): Promise<void>;
}
