import { describe, expect, it } from 'vitest';
import { DocumentSource } from '../enums/document-source.enum';
import { getApplicableRequiredDocumentTypes } from './required-documents.policy';

describe('required-documents policy', () => {
  const docTypes = [
    { id: '1', name: 'Zorunlu Staj Belgesi', source: DocumentSource.EXTERNAL_UPLOAD, isRequired: true },
    { id: '2', name: 'İşsizlik Fonu Katkı Formu', source: DocumentSource.EXTERNAL_UPLOAD, isRequired: true },
    { id: '3', name: 'SPAS Müstehaklık', source: DocumentSource.EXTERNAL_UPLOAD, isRequired: false },
    { id: '4', name: 'Staj Defteri', source: DocumentSource.SYSTEM_GENERATED, isRequired: true },
  ];

  it('requires İşsizlik Fonu form for paid internships and skips system-generated or optional docs', () => {
    expect(getApplicableRequiredDocumentTypes(docTypes, true).map((d) => d.id)).toEqual(['1', '2']);
  });

  it('exempts İşsizlik Fonu form when internship is unpaid', () => {
    expect(getApplicableRequiredDocumentTypes(docTypes, false).map((d) => d.id)).toEqual(['1']);
  });
});
