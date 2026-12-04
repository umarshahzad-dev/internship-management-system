import { useEffect } from 'react'

export function DocumentTitle({ title }: { title: string }) {
  useEffect(() => {
    document.title = `${title} | KTÜN IMAS`
  }, [title])

  return null
}
