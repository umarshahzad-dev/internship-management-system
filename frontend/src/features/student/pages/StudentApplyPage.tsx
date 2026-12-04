import { useSearchParams } from 'react-router-dom'
import { DocumentTitle } from '../../../components/ui'
import { ApplyWizard } from '../components/ApplyWizard'

export function StudentApplyPage() {
  const [searchParams] = useSearchParams()
  const id = searchParams.get('id')

  return (
    <div className="space-y-6">
      <DocumentTitle title="Yeni Staj Başvurusu" />

      <div>
        <span className="text-xs font-bold uppercase tracking-wider text-red">
          KTUN STAJ YÖNETİM SİSTEMİ
        </span>
        <h1 className="text-2xl font-bold text-navy mt-1">Staj Başvuru Sihirbazı</h1>
        <p className="text-xs text-gray-500 mt-1">
          Lütfen staj bilgilerinizi ve belgelerinizi 3 adımda eksiksiz doldurunuz.
        </p>
      </div>

      <ApplyWizard existingInternshipId={id} />
    </div>
  )
}
