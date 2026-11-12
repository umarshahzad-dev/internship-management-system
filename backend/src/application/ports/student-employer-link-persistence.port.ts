export interface StudentEmployerLinkRenewal {
  internshipId: string;
  tokenHash: string;
  createdAt: Date;
  expiresAt: Date;
  recipientEmail?: string;
  evaluationLink: string;
}

export abstract class IStudentEmployerLinkPersistence {
  abstract saveRenewal(renewal: StudentEmployerLinkRenewal): Promise<void>;
}
