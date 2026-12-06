import { Building2, Calendar, Check, FileCheck2 } from 'lucide-react'

export type ApplicationWizardStep = 1 | 2 | 3

type ApplicationWizardStepperProps = {
  currentStep: ApplicationWizardStep
  canNavigateToStep: (step: ApplicationWizardStep) => boolean
  onStepSelect: (step: ApplicationWizardStep) => void
}

const steps = [
  { number: 1, label: '1. Kurum ve Sorumlu', icon: Building2 },
  { number: 2, label: '2. Tarih ve Kapsam', icon: Calendar },
  { number: 3, label: '3. Evrak Yükleme', icon: FileCheck2 },
] as const

export function ApplicationWizardStepper({
  currentStep,
  canNavigateToStep,
  onStepSelect,
}: ApplicationWizardStepperProps) {
  return (
    <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm">
      <div className="flex items-center justify-between relative">
        <div className="absolute left-0 top-1/2 -translate-y-1/2 w-full h-1 bg-gray-100 rounded-full z-0" />
        <div
          className="absolute left-0 top-1/2 -translate-y-1/2 h-1 bg-navy transition-all duration-300 rounded-full z-0"
          style={{ width: `${((currentStep - 1) / 2) * 100}%` }}
        />

        {steps.map(({ number, label, icon: StepIcon }) => {
          const isDone = number < currentStep
          const isCurrent = number === currentStep
          const targetStep = number as ApplicationWizardStep

          return (
            <button
              key={number}
              type="button"
              onClick={() => {
                if (canNavigateToStep(targetStep)) onStepSelect(targetStep)
              }}
              className="relative z-10 flex flex-col items-center group cursor-pointer focus:outline-none"
            >
              <div
                className={`flex h-11 w-11 items-center justify-center rounded-full border-2 transition-all duration-200 shadow-sm ${
                  isDone
                    ? 'border-emerald-600 bg-emerald-600 text-white'
                    : isCurrent
                    ? 'border-navy bg-white text-navy ring-4 ring-navy/10 scale-105 font-bold'
                    : 'border-gray-200 bg-white text-gray-400'
                }`}
              >
                {isDone ? <Check className="h-5 w-5" /> : <StepIcon className="h-5 w-5" />}
              </div>
              <span
                className={`mt-2 text-xs font-semibold whitespace-nowrap ${
                  isCurrent ? 'text-navy font-bold' : isDone ? 'text-emerald-700' : 'text-gray-400'
                }`}
              >
                {label}
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
