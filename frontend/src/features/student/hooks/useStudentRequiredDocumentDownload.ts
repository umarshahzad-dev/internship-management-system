import {
  downloadRequiredInternshipDocument,
  getRequiredInternshipDocumentFallbackUrl,
} from '../api'

export function useStudentRequiredDocumentDownload() {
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
    } catch {
      window.open(getRequiredInternshipDocumentFallbackUrl(), '_blank')
    }
  }
}
