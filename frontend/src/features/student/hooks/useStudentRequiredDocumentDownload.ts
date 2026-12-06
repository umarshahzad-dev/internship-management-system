import { useToast } from '../../../components/ui'
import { normalizeApiError } from '../../../lib/api'
import { downloadRequiredInternshipDocument } from '../api'

export function useStudentRequiredDocumentDownload() {
  const { addToast } = useToast()

  return async () => {
    try {
      const data = await downloadRequiredInternshipDocument()
      const url = window.URL.createObjectURL(
        new Blob([data], { type: 'application/pdf' }),
      )
      const link = document.createElement('a')
      link.href = url
      link.setAttribute('download', 'zorunlu-staj-belgesi.pdf')
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.URL.revokeObjectURL(url)
    } catch (err: unknown) {
      addToast({
        variant: 'error',
        title: 'Belge indirilemedi',
        message: normalizeApiError(err).message,
      })
    }
  }
}
