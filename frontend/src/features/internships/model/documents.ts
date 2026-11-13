export interface RequiredDocumentType {
  id: string
  name: string
  isRequired?: boolean
  source?: string
}

export interface ApplicationDocument {
  id: string
  documentTypeId?: string
  documentType?: { id?: string; name?: string; isRequired?: boolean }
  documentTypeName?: string
  documentTypeIsRequired?: boolean
  documentTypeSource?: string
  originalFilename?: string
  status?: string
  versionNumber?: number
}

/** Build the latest status for every required external-upload document type. */
export function buildDocumentChecklist(
  types: RequiredDocumentType[],
  documents: ApplicationDocument[],
) {
  return types
    .filter(
      (type) =>
        type.isRequired &&
        (type.source ?? 'EXTERNAL_UPLOAD') === 'EXTERNAL_UPLOAD',
    )
    .map((type) => {
      const versions = documents.filter(
        (document) =>
          document.documentTypeId === type.id ||
          document.documentType?.id === type.id,
      )
      const latest = [...versions].sort(
        (a, b) => (b.versionNumber ?? 0) - (a.versionNumber ?? 0),
      )[0]
      return {
        ...type,
        status: latest?.status ?? 'PENDING',
        versionNumber: latest?.versionNumber ?? 0,
      }
    })
}
