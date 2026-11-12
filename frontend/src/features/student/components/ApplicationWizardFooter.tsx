import { Save, Send } from 'lucide-react'
import type { ApplicationWizardStep } from './ApplicationWizardStepper'

interface ApplicationWizardFooterProps {
  step: ApplicationWizardStep
  isSavingDraft: boolean
  isSubmitting: boolean
  isNextDisabled: boolean
  isSubmitDisabled: boolean
  onPrevious: () => void
  onSaveDraft: () => void
  onNext: () => void
  onSubmit: () => void
}

export function ApplicationWizardFooter({
  step,
  isSavingDraft,
  isSubmitting,
  isNextDisabled,
  isSubmitDisabled,
  onPrevious,
  onSaveDraft,
  onNext,
  onSubmit,
}: ApplicationWizardFooterProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 p-5 rounded-2xl bg-white border border-gray-200 shadow-sm">
      <div>
        {step > 1 && (
          <button
            type="button"
            onClick={onPrevious}
            className="px-4 py-2.5 rounded-xl border border-gray-300 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition"
          >
            Geri
          </button>
        )}
      </div>

      <div className="flex items-center gap-3">
        <button
          type="button"
          id="save-draft-btn"
          disabled={isSavingDraft}
          onClick={onSaveDraft}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-gray-300 bg-white text-sm font-semibold text-navy hover:bg-gray-50 transition shadow-sm"
        >
          <Save className="h-4 w-4" />
          {isSavingDraft ? 'Kaydediliyor...' : 'Taslak Olarak Kaydet'}
        </button>

        {step < 3 ? (
          <button
            type="button"
            id="wizard-next-btn"
            disabled={isNextDisabled}
            onClick={onNext}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-navy text-white text-sm font-bold hover:bg-navy-light disabled:opacity-40 transition shadow-sm"
          >
            İleri
          </button>
        ) : (
          <button
            type="button"
            id="submit-application-btn"
            disabled={isSubmitDisabled || isSubmitting}
            onClick={onSubmit}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-emerald-700 text-white text-sm font-bold hover:bg-emerald-800 disabled:opacity-40 transition shadow-md"
          >
            <Send className="h-4 w-4" />
            {isSubmitting ? 'İletiliyor...' : 'Başvuruyu Tamamla & Gönder'}
          </button>
        )}
      </div>
    </div>
  )
}
