import { useToast } from '../../../components/ui/useToast'
import { downloadResource } from '../api'

export function useAcademicResourceDownload() {
  const { addToast } = useToast()

  return async (id: string, fileName: string) => {
    try {
      const data = await downloadResource(id)
      const downloadName = fileName.toLowerCase().endsWith('.pdf')
        ? fileName
        : `${fileName}.pdf`
      const url = window.URL.createObjectURL(
        new Blob([data], { type: 'application/pdf' }),
      )
      const link = document.createElement('a')
      link.href = url
      link.setAttribute('download', downloadName)
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.URL.revokeObjectURL(url)
    } catch {
      addToast({
        title: 'İndirme Başarısız',
        message: 'Dosya indirilirken bir hata oluştu.',
        variant: 'error',
      })
    }
  }
}
