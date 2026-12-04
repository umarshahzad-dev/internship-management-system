import { useToast } from '../../../components/ui'
import { normalizeApiError } from '../../../lib/api'
import { downloadStudentResource } from '../api'
import type { StudentResource } from '../types'

export function useStudentResourceDownload() {
  const { addToast } = useToast()

  const handleDownload = async (resource: StudentResource) => {
    try {
      const data = await downloadStudentResource(resource.id)
      const url = window.URL.createObjectURL(new Blob([data]))
      const link = document.createElement('a')
      link.href = url
      link.setAttribute('download', `${resource.title}.pdf`)
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.URL.revokeObjectURL(url)
    } catch (err: unknown) {
      addToast({
        variant: 'error',
        title: 'Kaynak indirilemedi',
        message: normalizeApiError(err).message,
      })
    }
  }

  return { handleDownload }
}
