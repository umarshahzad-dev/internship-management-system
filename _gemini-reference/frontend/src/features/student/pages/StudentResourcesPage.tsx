import { useQuery } from '@tanstack/react-query'
import { FileText, Download, FolderGit2 } from 'lucide-react'
import { api } from '../../../lib/api'
import { DocumentTitle } from '../../../routes/pages'
import type { StudentResource } from '../types'

export function StudentResourcesPage() {
  const { data: resources = [], isLoading } = useQuery<StudentResource[]>({
    queryKey: ['student', 'resources'],
    queryFn: async () => {
      const res = await api.get<StudentResource[]>('/student/resources')
      return res.data
    },
  })

  const handleDownload = async (resource: StudentResource) => {
    try {
      const res = await api.get(`/student/resources/${resource.id}/download`, {
        responseType: 'blob',
      })
      const url = window.URL.createObjectURL(new Blob([res.data]))
      const link = document.createElement('a')
      link.href = url
      link.setAttribute('download', `${resource.title}.pdf`)
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.URL.revokeObjectURL(url)
    } catch {
      window.open(`/api/v1/student/resources/${resource.id}/download`, '_blank')
    }
  }

  return (
    <div className="space-y-6">
      <DocumentTitle title="Kılavuzlar ve Dokümanlar" />

      <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
        <h1 className="text-2xl font-bold text-navy">Staj Kılavuzları ve Yardımcı Belgeler</h1>
        <p className="text-xs text-gray-500 mt-1">
          Bölümünüz tarafından paylaşılan staj yönergeleri, uygulama esasları ve kılavuz dokümanlar.
        </p>
      </div>

      {isLoading ? (
        <div className="flex h-48 items-center justify-center rounded-2xl border border-gray-200 bg-white">
          <div className="flex items-center gap-3 text-sm text-gray-500">
            <div className="h-5 w-5 animate-spin rounded-full border-2 border-navy border-t-transparent" />
            Dokümanlar yükleniyor...
          </div>
        </div>
      ) : resources.length === 0 ? (
        <div className="p-12 text-center bg-white rounded-2xl border border-gray-200 shadow-sm">
          <FolderGit2 className="h-12 w-12 text-gray-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-navy">Yayınlanmış Kılavuz Bulunmuyor</h3>
          <p className="text-xs text-gray-400 mt-1">
            Bölümünüz henüz yardımcı doküman eklememiş.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {resources.map((res) => (
            <div
              key={res.id}
              className="flex flex-col justify-between p-5 rounded-2xl border border-gray-200 bg-white shadow-sm hover:shadow-md transition"
            >
              <div>
                <div className="flex items-center gap-3 mb-3">
                  <div className="p-2.5 rounded-xl bg-navy/5 text-navy">
                    <FileText className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h4 className="text-sm font-bold text-navy truncate">{res.title}</h4>
                    <span className="text-[10px] text-gray-400">
                      {new Date(res.createdAt).toLocaleDateString('tr-TR')} ·{' '}
                      {(() => {
                        const rawSize = res.fileSize ?? (res as any).sizeBytes ?? (res as any).size
                        const size = rawSize != null ? Number(rawSize) : null
                        return size != null && Number.isFinite(size)
                          ? `${Math.round(size / 1024)} KB`
                          : '—'
                      })()}
                    </span>
                  </div>
                </div>

                <p className="text-xs text-gray-600 line-clamp-3 mb-4">
                  {res.description || 'Açıklama bulunmuyor.'}
                </p>
              </div>

              <button
                type="button"
                onClick={() => handleDownload(res)}
                className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl border border-gray-200 bg-gray-50 text-xs font-bold text-navy hover:bg-navy hover:text-white transition shadow-sm"
              >
                <Download className="h-4 w-4" />
                İndir
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
