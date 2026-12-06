import { Download, FileText, Trash2 } from 'lucide-react'
import { Button } from '../../../components/ui'
import type { ResourceItem } from '../api'
import { formatBytes } from '../model/resource-formatters'

interface AcademicResourceListProps {
  resources: ResourceItem[]
  onDelete: (id: string) => void
  onDownload: (id: string, title: string) => void
}

export function AcademicResourceList({ resources, onDelete, onDownload }: AcademicResourceListProps) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {resources.map((resource) => (
        <div
          key={resource.id}
          className="flex flex-col justify-between rounded-xl border border-gray-200 bg-white p-4 shadow-sm transition hover:border-navy hover:shadow-md"
        >
          <div>
            <div className="flex items-start justify-between gap-2">
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-navy/5 text-navy">
                <FileText className="h-5 w-5" />
              </div>
              <Button
                variant="secondary"
                onClick={() => onDelete(resource.id)}
                className="text-gray-400 hover:text-red p-1"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>

            <h4 className="mt-3 font-bold text-sm text-navy line-clamp-1">{resource.title}</h4>
            {resource.description && (
              <p className="mt-1 text-xs text-gray-500 line-clamp-2">{resource.description}</p>
            )}
          </div>

          <div className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-between text-xs text-gray-500">
            <span className="font-mono tabular-nums">{formatBytes(resource.sizeBytes)}</span>
            <Button
              variant="outline"
              onClick={() => onDownload(resource.id, resource.title)}
              className="flex items-center gap-1 text-xs px-2.5 py-1"
            >
              <Download className="h-3 w-3" />
              <span>İndir</span>
            </Button>
          </div>
        </div>
      ))}
    </div>
  )
}
