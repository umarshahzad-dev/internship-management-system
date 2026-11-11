import type { StudentApplicationDocumentType } from '../api/application'

export function isRequiredApplicationDocument(
  documentType: Pick<StudentApplicationDocumentType, 'name' | 'isRequired'>,
  isPaidInternship: boolean,
): boolean {
  const name = documentType.name.toLowerCase()
  const isUnemploymentInsuranceDocument =
    name.includes('işsizlik') || name.includes('issizlik')

  if (isUnemploymentInsuranceDocument) return isPaidInternship
  return documentType.isRequired
}
