import { useNavigate } from 'react-router-dom'
import { AlertCircle, ArrowRight } from 'lucide-react'
import type { NextActionType } from '../types'
import { ACTION_BANNERS } from '../model/dynamic-action-banner-presentation'

interface DynamicActionBannerProps {
  internshipId: string
  nextAction: NextActionType
  revisionNote?: string | null
}

export function DynamicActionBanner({
  internshipId,
  nextAction,
  revisionNote,
}: DynamicActionBannerProps) {
  const navigate = useNavigate()
  const content = ACTION_BANNERS[nextAction]

  if (!content) return null

  const Icon = content.icon
  const destination =
    content.destination === 'application'
      ? `/student/apply?id=${internshipId}`
      : `/student/internships/${internshipId}`
  const message = (
    <div className="flex items-start gap-3">
      <div className={content.iconContainerClassName}>
        <Icon className="h-5 w-5" />
      </div>
      <div>
        <h4 className={content.titleClassName}>{content.title}</h4>
        <p className={content.descriptionClassName}>{content.description}</p>
      </div>
    </div>
  )
  const button = (
    <button
      type="button"
      onClick={() => navigate(destination)}
      className={content.buttonClassName}
    >
      {content.buttonLabel}
      <ArrowRight className="h-4 w-4" />
    </button>
  )

  return (
    <div className={content.containerClassName}>
      {content.revisionStyle ? (
        <div className={content.rowClassName}>
          {message}
          {button}
        </div>
      ) : (
        <>
          {message}
          {button}
        </>
      )}
      {content.revisionStyle && revisionNote && (
        <div className="mt-2 p-3 rounded-xl bg-white border border-rose-200 text-xs text-rose-900 flex items-start gap-2">
          <AlertCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
          <div>
            <span className="font-bold">Komisyon Notu:</span> {revisionNote}
          </div>
        </div>
      )}
    </div>
  )
}
