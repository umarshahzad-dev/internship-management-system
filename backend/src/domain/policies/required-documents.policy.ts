import { DocumentSource } from '../enums/document-source.enum';

export interface RequiredDocumentTypeCandidate {
  id: string;
  name: string;
  source: DocumentSource;
  isRequired: boolean;
}

export function getApplicableRequiredDocumentTypes<
  T extends RequiredDocumentTypeCandidate,
>(docTypes: readonly T[], isPaidInternship: boolean): T[] {
  return docTypes.filter((dt) => {
    if (!dt.isRequired || dt.source !== DocumentSource.EXTERNAL_UPLOAD) {
      return false;
    }
    const lowerName = dt.name.toLocaleLowerCase('tr-TR');
    const isIssizlik =
      lowerName.includes('işsizlik') || lowerName.includes('issizlik');
    if (isIssizlik && !isPaidInternship) {
      return false;
    }
    return true;
  });
}
