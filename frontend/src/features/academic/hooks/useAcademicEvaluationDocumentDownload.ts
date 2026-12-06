import { useToast } from '../../../components/ui/useToast'
import { downloadEvaluationDocument } from '../api'

export function useAcademicEvaluationDocumentDownload() {
  const { addToast } = useToast()

  return async (url: string, filename: string) => {
    try {
      const data = await downloadEvaluationDocument(url)
      const blobUrl = window.URL.createObjectURL(new Blob([data]))
      const link = document.createElement('a')
      link.href = blobUrl
      link.setAttribute('download', filename)
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.URL.revokeObjectURL(blobUrl)
    } catch {
      addToast({ variant: 'error', title: 'Belge indirilemedi.' })
    }
  }
}
