export interface AcademicEmployerLinkRenewal {
  internshipId: string;
  tokenHash: string;
  plainToken: string;
  createdAt: Date;
  expiresAt: Date;
  recipientEmail?: string;
}

export abstract class IAcademicEmployerLinkPersistence {
  abstract saveRenewal(renewal: AcademicEmployerLinkRenewal): Promise<void>;
}
