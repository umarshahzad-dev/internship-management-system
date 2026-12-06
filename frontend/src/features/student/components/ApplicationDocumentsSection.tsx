import { FileText, Trash2, Upload } from 'lucide-react'
import type { StudentApplicationDocumentType } from '../api/application'
import type { StudentInternshipDetail } from '../types'
import { isRequiredApplicationDocument } from '../model/application-documents'

interface ApplicationDocumentsSectionProps {
  hasInternshipId: boolean
  documentTypes: StudentApplicationDocumentType[]
  uploadedDocuments: StudentInternshipDetail['documents']
  isPaidInternship: boolean
  isDeletePending: boolean
  onDelete: (documentId: string) => void
  onUpload: (documentTypeId: string, file: File) => void
}

export function ApplicationDocumentsSection({
  hasInternshipId,
  documentTypes,
  uploadedDocuments,
  isPaidInternship,
  isDeletePending,
  onDelete,
  onUpload,
}: ApplicationDocumentsSectionProps) {
  return (
    <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm space-y-6 animate-in fade-in-50">
      <div className="border-b border-gray-100 pb-4">
        <h3 className="text-base font-bold text-navy">Adım 3: Zorunlu ve Ek Belgeler</h3>
        <p className="text-xs text-gray-500 mt-1">
          Bölümünüzün talep ettiği zorunlu evrakları yükleyiniz. PDF veya görsel formatında dosya yükleyebilirsiniz.
        </p>
      </div>

      {!hasInternshipId ? (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
          Evrak yükleyebilmek için lütfen önce "Taslak Olarak Kaydet" butonuna basarak başvuruyu oluşturunuz.
        </div>
      ) : (
        <div className="space-y-4">
          {documentTypes.map((documentType) => {
            const uploaded = uploadedDocuments.find(
              (document) => document.documentTypeId === documentType.id,
            )
            return (
              <div
                key={documentType.id}
                className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 rounded-xl border border-gray-200 bg-gray-50/50"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="text-sm font-bold text-navy">{documentType.name}</h4>
                    {isRequiredApplicationDocument(documentType, isPaidInternship) ? (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800">
                        Zorunlu
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-gray-100 text-gray-600">
                        İsteğe Bağlı
                      </span>
                    )}
                  </div>
                  {documentType.description && (
                    <p className="text-xs text-gray-500 mt-1">{documentType.description}</p>
                  )}
                  {uploaded && (
                    <p className="text-xs text-emerald-700 font-semibold flex items-center gap-1 mt-1.5">
                      <FileText className="h-3.5 w-3.5" />
                      {uploaded.originalFilename} (v{uploaded.versionNumber})
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {uploaded ? (
                    <button
                      type="button"
                      onClick={() => onDelete(uploaded.id)}
                      disabled={isDeletePending}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-rose-200 bg-rose-50 text-xs font-semibold text-rose-700 hover:bg-rose-100 transition"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Sil
                    </button>
                  ) : null}

                  <label className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-gray-300 bg-white text-xs font-bold text-navy hover:bg-gray-50 transition cursor-pointer shadow-sm">
                    <Upload className="h-3.5 w-3.5" />
                    {uploaded ? 'Yenisini Yükle' : 'Dosya Seç & Yükle'}
                    <input
                      type="file"
                      accept=".pdf,image/png,image/jpeg"
                      className="hidden"
                      onChange={(event) => {
                        if (event.target.files?.[0]) {
                          onUpload(documentType.id, event.target.files[0])
                        }
                      }}
                    />
                  </label>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
