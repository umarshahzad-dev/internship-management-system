import { useState, useEffect, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Building2,
  Calendar,
  FileCheck2,
  Upload,
  Trash2,
  Check,
  AlertTriangle,
  FileText,
  Save,
  Send,
} from 'lucide-react'
import { api } from '../../../lib/api'
import { useToast } from '../../../components/ui'
import type { StudentCompany, StudentInternshipDetail } from '../types'

interface ApplyWizardProps {
  existingInternshipId?: string | null
}

const SCOPE_OPTIONS = [
  { id: 'SOFTWARE', label: 'Yazılım Geliştirme' },
  { id: 'HARDWARE', label: 'Donanım ve Gömülü Sistemler' },
  { id: 'NETWORK', label: 'Ağ ve Siber Güvenlik' },
  { id: 'PROJECT', label: 'Proje Yönetimi ve Analiz' },
  { id: 'OTHER', label: 'Diğer' },
]

const SUPERVISOR_BRANCHES = [
  'Yazılım',
  'Bilgisayar',
  'Elektronik',
  'Sistem',
  'Diğer',
]

interface DocumentTypeItem {
  id: string
  name: string
  description?: string
  isRequired: boolean
  source: string
}

export function ApplyWizard({ existingInternshipId }: ApplyWizardProps) {
  const navigate = useNavigate()
  const { addToast } = useToast()
  const queryClient = useQueryClient()

  const [step, setStep] = useState<1 | 2 | 3>(1)
  const [internshipId, setInternshipId] = useState<string | null>(existingInternshipId || null)
  const [submitError, setSubmitError] = useState<string | null>(null)

  const extractErrorMessage = (err: unknown, fallback: string): string => {
    if (!err) return fallback
    const anyErr = err as {
      message?: string
      response?: { data?: { error?: { message?: unknown }; message?: unknown } }
    }
    const raw = anyErr.response?.data?.error?.message ?? anyErr.response?.data?.message ?? anyErr.message
    if (Array.isArray(raw)) {
      return raw.map((m) => String(m)).join('\n')
    }
    if (typeof raw === 'string' && raw.trim()) {
      return raw
    }
    return fallback
  }

  // Step 1 State: Company & Supervisor
  const [companyMode, setCompanyMode] = useState<'SELECT' | 'NEW'>('SELECT')
  const [selectedCompanyId, setSelectedCompanyId] = useState<string>('')
  const [companySearch, setCompanySearch] = useState<string>('')
  const [newCompany, setNewCompany] = useState({
    name: '',
    taxNumber: '',
    sgkNumber: '',
    city: '',
    address: '',
    industry: '',
    phone: '',
    fax: '',
    website: '',
    contactEmail: '',
  })
  const [supervisor, setSupervisor] = useState({
    fullName: '',
    branch: 'Yazılım',
    title: '',
    email: '',
  })

  // Step 2 State: Dates & Scope
  const [startDate, setStartDate] = useState<string>('')
  const [endDate, setEndDate] = useState<string>('')
  const [scopes, setScopes] = useState<string[]>(['SOFTWARE'])
  const [scopeOtherNote, setScopeOtherNote] = useState<string>('')
  const [isRemote, setIsRemote] = useState<boolean>(false)
  const [isPaidInternship, setIsPaidInternship] = useState<boolean>(true)

  // Fetch verified companies
  const { data: companies = [] } = useQuery<StudentCompany[]>({
    queryKey: ['student', 'companies', 'select-list'],
    queryFn: async () => {
      const res = await api.get<{ items?: StudentCompany[]; data?: StudentCompany[] }>('/student/companies?limit=100')
      return res.data?.items ?? res.data?.data ?? []
    },
  })

  // Fetch calendar for holidays and active term to compute working days accurately
  const { data: calendarData } = useQuery<{
    terms?: Array<{
      id: string
      termName: string
      applicationStart: string
      applicationEnd: string
      internshipStart: string
      internshipEnd: string
    }>
    holidays: { date: string }[]
    activeWindow?: {
      id?: string
      termName: string
      applicationStart: string
      applicationEnd: string
      internshipStart?: string
      internshipEnd?: string
    } | null
  }>({
    queryKey: ['student', 'calendar'],
    queryFn: async () => {
      const res = await api.get('/student/calendar')
      return res.data
    },
  })

  // Fetch document types
  const { data: docTypes = [] } = useQuery<DocumentTypeItem[]>({
    queryKey: ['student', 'document-types'],
    queryFn: async () => {
      const res = await api.get<{ items?: DocumentTypeItem[] } | DocumentTypeItem[]>('/document-types')
      const items = Array.isArray(res.data) ? res.data : (res.data?.items ?? [])
      return items.filter((d) => d.source === 'EXTERNAL_UPLOAD')
    },
  })

  // Fetch student profile for department min/max internship days
  const { data: studentProfile } = useQuery<{
    department?: string
    minInternshipDays?: number
    maxInternshipDays?: number
  }>({
    queryKey: ['student', 'profile'],
    queryFn: async () => {
      const res = await api.get('/student/profile')
      return res.data
    },
  })

  const minInternshipDays = studentProfile?.minInternshipDays ?? 20
  const maxInternshipDays = studentProfile?.maxInternshipDays ?? 60

  // Fetch existing internship if ID provided
  const { data: existingData } = useQuery<StudentInternshipDetail>({
    queryKey: ['student', 'internship', internshipId],
    queryFn: async () => {
      if (!internshipId) throw new Error('No ID')
      const res = await api.get<StudentInternshipDetail>(`/student/internships/${internshipId}`)
      return res.data
    },
    enabled: Boolean(internshipId),
  })

  // Populate form if existing data loaded
  useEffect(() => {
    if (!existingData) return
    const timer = setTimeout(() => {
      if (existingData.company?.id) {
        setSelectedCompanyId(existingData.company.id)
        setCompanyMode('SELECT')
      }
      if (existingData.supervisor) {
        setSupervisor({
          fullName: existingData.supervisor.fullName || '',
          branch: existingData.supervisor.branch || 'Yazılım',
          title: existingData.supervisor.title || '',
          email: existingData.supervisor.email || '',
        })
      }
      if (existingData.startDate) {
        setStartDate(new Date(existingData.startDate).toISOString().slice(0, 10))
      }
      if (existingData.endDate) {
        setEndDate(new Date(existingData.endDate).toISOString().slice(0, 10))
      }
      if (existingData.scope) {
        setScopes(existingData.scope)
      }
      if (existingData.scopeOtherNote) {
        setScopeOtherNote(existingData.scopeOtherNote)
      }
      setIsRemote(Boolean(existingData.isRemote))
      setIsPaidInternship(existingData.isPaidInternship !== false)

      if (existingData.status === 'REVISION_REQUESTED') {
        // If revision on application, preselect relevant step (e.g. Evrak or Kurum)
        setStep(3)
      }
    }, 0)
    return () => clearTimeout(timer)
  }, [existingData])

  // Live Working Days Calculation (Strictly Mon-Fri, minus calendar holidays)
  const calculatedWorkingDays = useMemo(() => {
    if (!startDate || !endDate) return 0
    const start = new Date(startDate)
    const end = new Date(endDate)
    if (start > end) return 0

    const holidaySet = new Set(
      (calendarData?.holidays || []).map((h) => new Date(h.date).toISOString().slice(0, 10)),
    )

    let count = 0
    const cur = new Date(start)
    while (cur <= end) {
      const dayOfWeek = cur.getUTCDay()
      // Mon=1 ... Fri=5
      if (dayOfWeek >= 1 && dayOfWeek <= 5) {
        const dStr = cur.toISOString().slice(0, 10)
        if (!holidaySet.has(dStr)) {
          count++
        }
      }
      cur.setUTCDate(cur.getUTCDate() + 1)
    }
    return count
  }, [startDate, endDate, calendarData])

  const isWorkingDaysValid =
    calculatedWorkingDays >= minInternshipDays && calculatedWorkingDays <= maxInternshipDays

  const getFilledPayload = () => {
    const payload: Record<string, unknown> = {
      isRemote,
      isPaidInternship,
    }
    if (supervisor.fullName || supervisor.email) {
      payload.supervisor = supervisor
    }
    if (startDate) payload.startDate = startDate
    if (endDate) payload.endDate = endDate
    if (scopes.length > 0) {
      payload.scope = scopes
      if (scopes.includes('OTHER') && scopeOtherNote) {
        payload.scopeOtherNote = scopeOtherNote
      }
    }
    if (companyMode === 'SELECT' && selectedCompanyId) {
      payload.companyId = selectedCompanyId
    } else if (companyMode === 'NEW' && newCompany.name && newCompany.taxNumber) {
      payload.newCompany = newCompany
    }
    return payload
  }

  // Create / Update Draft Mutation (sends only currently filled fields)
  const saveDraftMutation = useMutation({
    mutationFn: async () => {
      setSubmitError(null)
      const payload = getFilledPayload()
      if (internshipId) {
        const res = await api.patch<{ id: string }>(
          `/student/internships/${internshipId}/draft`,
          payload,
        )
        return { id: res.data.id }
      } else {
        const res = await api.post<{ id: string }>(
          '/student/internships/draft',
          payload,
        )
        return { id: res.data.id }
      }
    },
    onSuccess: (data) => {
      setSubmitError(null)
      setInternshipId(data.id)
      void queryClient.invalidateQueries({ queryKey: ['student'] })
      addToast({ variant: 'success', title: 'Başvuru taslağı kaydedildi.' })
    },
    onError: (err: unknown) => {
      const msg = extractErrorMessage(err, 'Taslak kaydedilemedi.')
      setSubmitError(msg)
      addToast({ variant: 'error', title: msg })
    },
  })

  // Advance step locally without network calls
  const handleNextStep = () => {
    setSubmitError(null)
    if (step === 1 && isStep1Valid) {
      setStep(2)
    } else if (step === 2) {
      if (!isDateWithinTerm && activeTerm?.internshipStart && activeTerm?.internshipEnd) {
        addToast({
          variant: 'error',
          title: 'Geçersiz Tarih Aralığı',
          message: `Staj tarihleri ${activeTerm.internshipStart} ile ${activeTerm.internshipEnd} arasında olmalıdır.`,
        })
        return
      }
      if (isStep2Valid) {
        setStep(3)
      }
    }
  }

  // Submit Application Mutation
  const submitApplicationMutation = useMutation({
    mutationFn: async () => {
      setSubmitError(null)
      let activeId = internshipId
      if (!activeId) {
        const payload: Record<string, unknown> = {
          supervisor,
          startDate,
          endDate,
          scope: scopes,
          scopeOtherNote: scopes.includes('OTHER') ? scopeOtherNote : null,
          isRemote,
        }
        if (companyMode === 'SELECT') {
          payload.companyId = selectedCompanyId
        } else {
          payload.newCompany = newCompany
        }
        const draftRes = await api.post<{ id: string }>(
          '/student/internships/draft',
          payload,
        )
        activeId = draftRes.data.id
        setInternshipId(activeId)
      }
      const res = await api.post(`/student/internships/${activeId}/submit`)
      return res.data
    },
    onSuccess: () => {
      setSubmitError(null)
      addToast({ variant: 'success', title: 'Staj başvurunuz başarıyla komisyona iletildi!' })
      void queryClient.invalidateQueries({ queryKey: ['student'] })
      navigate('/student/dashboard')
    },
    onError: (err: unknown) => {
      const msg = extractErrorMessage(err, 'Başvuru tamamlanamadı.')
      setSubmitError(msg)
      addToast({ variant: 'error', title: msg })
    },
  })

  // Document Upload Mutation
  const uploadDocMutation = useMutation({
    mutationFn: async ({ docTypeId, file }: { docTypeId: string; file: File }) => {
      setSubmitError(null)
      let activeId = internshipId
      if (!activeId) {
        const payload: Record<string, unknown> = {
          supervisor,
          startDate,
          endDate,
          scope: scopes,
          scopeOtherNote: scopes.includes('OTHER') ? scopeOtherNote : null,
          isRemote,
        }
        if (companyMode === 'SELECT') {
          payload.companyId = selectedCompanyId
        } else {
          payload.newCompany = newCompany
        }
        const draftRes = await api.post<{ id: string }>(
          '/student/internships/draft',
          payload,
        )
        activeId = draftRes.data.id
        setInternshipId(activeId)
      }
      const formData = new FormData()
      formData.append('file', file)
      formData.append('documentTypeId', docTypeId)

      const res = await api.post(
        `/student/internships/${activeId}/documents`,
        formData,
        { headers: { 'Content-Type': 'multipart/form-data' } },
      )
      return res.data
    },
    onSuccess: () => {
      setSubmitError(null)
      addToast({ variant: 'success', title: 'Belge başarıyla yüklendi.' })
      void queryClient.invalidateQueries({ queryKey: ['student', 'internship', internshipId] })
    },
    onError: (err: unknown) => {
      const msg = extractErrorMessage(err, 'Belge yüklenemedi.')
      setSubmitError(msg)
      addToast({ variant: 'error', title: msg })
    },
  })

  // Document Delete Mutation
  const deleteDocMutation = useMutation({
    mutationFn: async (docId: string) => {
      if (!internshipId) return
      await api.delete(`/student/internships/${internshipId}/documents/${docId}`)
    },
    onSuccess: () => {
      addToast({ variant: 'success', title: 'Belge silindi.' })
      void queryClient.invalidateQueries({ queryKey: ['student', 'internship', internshipId] })
    },
    onError: (err: { message?: string } | Error) => {
      addToast({ variant: 'error', title: err.message || 'Belge silinemedi.' })
    },
  })

  // Step 1 Validation
  const isStep1Valid = Boolean(
    (companyMode === 'SELECT'
      ? selectedCompanyId
      : newCompany.name.trim() &&
        newCompany.taxNumber.trim() &&
        newCompany.city.trim() &&
        newCompany.address.trim() &&
        newCompany.industry.trim() &&
        newCompany.contactEmail.trim()) &&
      supervisor.fullName.trim() &&
      supervisor.title.trim() &&
      supervisor.email.trim(),
  )

  const activeTerm =
    calendarData?.activeWindow || (calendarData?.terms && calendarData.terms[0])

  const isDateWithinTerm = useMemo(() => {
    if (!startDate || !endDate || !activeTerm?.internshipStart || !activeTerm?.internshipEnd) {
      return true
    }
    return startDate >= activeTerm.internshipStart && endDate <= activeTerm.internshipEnd
  }, [startDate, endDate, activeTerm])

  // Step 2 Validation
  const isStep2Valid =
    Boolean(startDate && endDate && new Date(startDate) < new Date(endDate)) &&
    isDateWithinTerm &&
    isWorkingDaysValid &&
    scopes.length > 0

  // Step 3 Validation: All required docTypes have an uploaded document
  const isDocTypeRequired = (dt: DocumentTypeItem) => {
    const isIssizlik =
      dt.name.toLowerCase().includes('işsizlik') ||
      dt.name.toLowerCase().includes('issizlik')
    if (isIssizlik) return isPaidInternship
    return dt.isRequired
  }

  const uploadedDocs = existingData?.documents || []
  const uploadedDocTypeIds = new Set(uploadedDocs.map((d) => d.documentTypeId))
  const requiredDocTypes = docTypes.filter(isDocTypeRequired)
  const allRequiredDocsUploaded =
    requiredDocTypes.length === 0 ||
    requiredDocTypes.every((req) => uploadedDocTypeIds.has(req.id))

  const filteredCompanies = companies.filter(
    (c) =>
      c.name.toLowerCase().includes(companySearch.toLowerCase()) ||
      c.city.toLowerCase().includes(companySearch.toLowerCase()),
  )

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Revision Note Banner if applicable */}
      {existingData?.academicNote && existingData.status === 'REVISION_REQUESTED' && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 shadow-sm flex items-start gap-3">
          <AlertTriangle className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />
          <div>
            <h4 className="text-sm font-bold text-rose-950">Komisyon Düzeltme / Revizyon Talebi</h4>
            <p className="text-xs text-rose-800 mt-1">{existingData.academicNote}</p>
          </div>
        </div>
      )}

      {/* Stepper Header */}
      <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm">
        <div className="flex items-center justify-between relative">
          <div className="absolute left-0 top-1/2 -translate-y-1/2 w-full h-1 bg-gray-100 rounded-full z-0" />
          <div
            className="absolute left-0 top-1/2 -translate-y-1/2 h-1 bg-navy transition-all duration-300 rounded-full z-0"
            style={{ width: `${((step - 1) / 2) * 100}%` }}
          />

          {[
            { num: 1, label: '1. Kurum ve Sorumlu', icon: Building2 },
            { num: 2, label: '2. Tarih ve Kapsam', icon: Calendar },
            { num: 3, label: '3. Evrak Yükleme', icon: FileCheck2 },
          ].map((s) => {
            const isDone = s.num < step
            const isCurrent = s.num === step
            return (
              <button
                key={s.num}
                type="button"
                onClick={() => {
                  // Only allow jumping back or forward if validated
                  if (s.num < step || (s.num === 2 && isStep1Valid) || (s.num === 3 && isStep1Valid && isStep2Valid)) {
                    setStep(s.num as 1 | 2 | 3)
                  }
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
                  {isDone ? <Check className="h-5 w-5" /> : <s.icon className="h-5 w-5" />}
                </div>
                <span
                  className={`mt-2 text-xs font-semibold whitespace-nowrap ${
                    isCurrent ? 'text-navy font-bold' : isDone ? 'text-emerald-700' : 'text-gray-400'
                  }`}
                >
                  {s.label}
                </span>
              </button>
            )
          })}
        </div>
      </div>

      {/* STEP 1: Kurum ve Sorumlu */}
      {step === 1 && (
        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm space-y-6 animate-in fade-in-50">
          <div className="border-b border-gray-100 pb-4">
            <h3 className="text-base font-bold text-navy">Adım 1: Kurum ve Yetkili Bilgileri</h3>
            <p className="text-xs text-gray-500 mt-1">
              Staj yapacağınız kurumu doğrulanmış listeden seçebilir veya yeni bir firma kaydı oluşturabilirsiniz.
            </p>
          </div>

          {/* Mode Switcher */}
          <div className="flex rounded-xl bg-gray-100 p-1 max-w-md">
            <button
              type="button"
              onClick={() => setCompanyMode('SELECT')}
              className={`flex-1 py-2 text-xs font-bold rounded-lg transition ${
                companyMode === 'SELECT'
                  ? 'bg-white text-navy shadow-sm'
                  : 'text-gray-600 hover:text-navy'
              }`}
            >
              Doğrulanmış Firmalardan Seç
            </button>
            <button
              type="button"
              onClick={() => setCompanyMode('NEW')}
              className={`flex-1 py-2 text-xs font-bold rounded-lg transition ${
                companyMode === 'NEW'
                  ? 'bg-white text-navy shadow-sm'
                  : 'text-gray-600 hover:text-navy'
              }`}
            >
              + Yeni Firma Ekle
            </button>
          </div>

          {/* Company Picker */}
          {companyMode === 'SELECT' ? (
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-700 mb-1.5">
                  Firma Ara ve Seç
                </label>
                <input
                  type="text"
                  placeholder="Firma adı veya şehir ile filtrele..."
                  value={companySearch}
                  onChange={(e) => setCompanySearch(e.target.value)}
                  className="w-full rounded-xl border border-gray-300 p-3 text-sm focus:border-navy focus:outline-none focus:ring-1 focus:ring-navy"
                />
              </div>

              <div className="max-h-52 overflow-y-auto divide-y divide-gray-100 border border-gray-200 rounded-xl">
                {filteredCompanies.length === 0 ? (
                  <div className="p-4 text-center text-xs text-gray-400">
                    Eşleşen doğrulanmış firma bulunamadı. "Yeni Firma Ekle" sekmesini kullanabilirsiniz.
                  </div>
                ) : (
                  filteredCompanies.map((c) => {
                    const isSelected = selectedCompanyId === c.id
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setSelectedCompanyId(c.id)}
                        className={`w-full flex items-center justify-between p-3.5 text-left transition ${
                          isSelected ? 'bg-navy/5 text-navy font-bold' : 'hover:bg-gray-50 text-gray-800'
                        }`}
                      >
                        <div>
                          <p className="text-sm font-semibold">{c.name}</p>
                          <p className="text-xs text-gray-500">
                            {c.city} · {c.industry} · Vergi No: {c.taxNumber}
                          </p>
                        </div>
                        {isSelected && <Check className="h-4 w-4 text-navy shrink-0" />}
                      </button>
                    )
                  })
                )}
              </div>
            </div>
          ) : (
            /* New Company Form */
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl bg-gray-50/50 border border-gray-200">
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-gray-700 mb-1">Firma Tam Adı *</label>
                <input
                  type="text"
                  required
                  value={newCompany.name}
                  onChange={(e) => setNewCompany({ ...newCompany, name: e.target.value })}
                  placeholder="Örn: Aselsan Konya Silah Sistemleri A.Ş."
                  className="w-full rounded-xl border border-gray-300 p-2.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Vergi Kimlik Numarası *</label>
                <input
                  type="text"
                  required
                  value={newCompany.taxNumber}
                  onChange={(e) => setNewCompany({ ...newCompany, taxNumber: e.target.value })}
                  placeholder="10 haneli VKN"
                  className="w-full rounded-xl border border-gray-300 p-2.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">SGK Sicil Numarası</label>
                <input
                  type="text"
                  value={newCompany.sgkNumber}
                  onChange={(e) => setNewCompany({ ...newCompany, sgkNumber: e.target.value })}
                  placeholder="İsteğe bağlı"
                  className="w-full rounded-xl border border-gray-300 p-2.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">İl / Şehir *</label>
                <input
                  type="text"
                  required
                  value={newCompany.city}
                  onChange={(e) => setNewCompany({ ...newCompany, city: e.target.value })}
                  placeholder="Konya"
                  className="w-full rounded-xl border border-gray-300 p-2.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Sektör *</label>
                <input
                  type="text"
                  required
                  value={newCompany.industry}
                  onChange={(e) => setNewCompany({ ...newCompany, industry: e.target.value })}
                  placeholder="Savunma Sanayii / Bilişim"
                  className="w-full rounded-xl border border-gray-300 p-2.5 text-sm"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-gray-700 mb-1">Açık Adres *</label>
                <input
                  type="text"
                  required
                  value={newCompany.address}
                  onChange={(e) => setNewCompany({ ...newCompany, address: e.target.value })}
                  placeholder="Cadde, Mahalle, No, İlçe"
                  className="w-full rounded-xl border border-gray-300 p-2.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">İletişim E-posta *</label>
                <input
                  type="email"
                  required
                  value={newCompany.contactEmail}
                  onChange={(e) => setNewCompany({ ...newCompany, contactEmail: e.target.value })}
                  placeholder="staj@firma.example"
                  className="w-full rounded-xl border border-gray-300 p-2.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Telefon Numarası</label>
                <input
                  type="tel"
                  value={newCompany.phone}
                  onChange={(e) => setNewCompany({ ...newCompany, phone: e.target.value })}
                  placeholder="0332..."
                  className="w-full rounded-xl border border-gray-300 p-2.5 text-sm"
                />
              </div>
            </div>
          )}

          {/* Supervisor Information */}
          <div className="border-t border-gray-100 pt-5 space-y-4">
            <h4 className="text-sm font-bold text-navy uppercase tracking-wider">
              Kurum Staj Sorumlusu (Mühendis / Yetkili)
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Ad Soyad *</label>
                <input
                  type="text"
                  required
                  value={supervisor.fullName}
                  onChange={(e) => setSupervisor({ ...supervisor, fullName: e.target.value })}
                  placeholder="Örn: Dr. Ahmet Yılmaz"
                  className="w-full rounded-xl border border-gray-300 p-2.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Branş *</label>
                <select
                  value={supervisor.branch}
                  onChange={(e) => setSupervisor({ ...supervisor, branch: e.target.value })}
                  className="w-full rounded-xl border border-gray-300 p-2.5 text-sm bg-white"
                >
                  {SUPERVISOR_BRANCHES.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Unvan *</label>
                <input
                  type="text"
                  required
                  value={supervisor.title}
                  onChange={(e) => setSupervisor({ ...supervisor, title: e.target.value })}
                  placeholder="Örn: Kıdemli Yazılım Mühendisi"
                  className="w-full rounded-xl border border-gray-300 p-2.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Yetkili E-posta Adresi *
                </label>
                <input
                  type="email"
                  required
                  value={supervisor.email}
                  onChange={(e) => setSupervisor({ ...supervisor, email: e.target.value })}
                  placeholder="ahmet@firma.example"
                  className="w-full rounded-xl border border-gray-300 p-2.5 text-sm"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* STEP 2: Tarih ve Kapsam */}
      {step === 2 && (
        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm space-y-6 animate-in fade-in-50">
          <div className="border-b border-gray-100 pb-4">
            <h3 className="text-base font-bold text-navy">Adım 2: Staj Tarihleri ve Kapsamı</h3>
            <p className="text-xs text-gray-500 mt-1">
              Staj başlangıç ve bitiş tarihlerini belirleyiniz. Sistem resmî tatilleri ve hafta sonlarını otomatik olarak düşecektir.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-700 mb-1.5">
                Başlangıç Tarihi *
              </label>
              <input
                type="date"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full rounded-xl border border-gray-300 p-3 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-700 mb-1.5">
                Bitiş Tarihi *
              </label>
              <input
                type="date"
                required
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full rounded-xl border border-gray-300 p-3 text-sm"
              />
            </div>
          </div>

          {activeTerm && activeTerm.internshipStart && activeTerm.internshipEnd && (
            <div className="p-3 bg-blue-50/80 border border-blue-200 rounded-xl text-xs text-blue-900 flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold">
                {activeTerm.termName} Staj Dönemi Aralığı: {activeTerm.internshipStart} — {activeTerm.internshipEnd}
              </span>
              <span className="text-gray-500">
                Başvuru Dönemi: {activeTerm.applicationStart} — {activeTerm.applicationEnd}
              </span>
            </div>
          )}

          {!isDateWithinTerm && activeTerm?.internshipStart && activeTerm?.internshipEnd && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 flex items-center gap-2 font-medium">
              <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600" />
              <span>
                Seçilen staj tarihleri, aktif akademik dönemin staj tarih aralığı ({activeTerm.internshipStart} – {activeTerm.internshipEnd}) dışında kalamaz.
              </span>
            </div>
          )}

          {/* Working Days Calculation Indicator */}
          <div
            className={`p-4 rounded-xl border flex items-center justify-between transition ${
              isWorkingDaysValid
                ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                : 'bg-amber-50 border-amber-200 text-amber-950'
            }`}
          >
            <div className="flex items-center gap-3">
              <Calendar
                className={`h-5 w-5 ${
                  isWorkingDaysValid ? 'text-emerald-700' : 'text-amber-700'
                }`}
              />
              <div>
                <p className="text-sm font-bold">
                  Hesaplanan İş Günü: <span className="text-lg">{calculatedWorkingDays} Gün</span>
                </p>
                <p className="text-xs text-gray-600">
                  (Pazartesi-Cuma strictly 5 gün; resmî tatiller ve hafta sonları hariç)
                </p>
              </div>
            </div>

            {calculatedWorkingDays < minInternshipDays && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-amber-200/60 text-amber-900 text-xs font-bold shrink-0">
                <AlertTriangle className="h-4 w-4" />
                Bölüm asgarisi {minInternshipDays} iş günüdür!
              </span>
            )}
            {calculatedWorkingDays > maxInternshipDays && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-amber-200/60 text-amber-900 text-xs font-bold shrink-0">
                <AlertTriangle className="h-4 w-4" />
                Bölüm azamisi {maxInternshipDays} iş günüdür!
              </span>
            )}
          </div>

          {/* Scope Checkboxes */}
          <div className="space-y-3">
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-700">
              Staj Kapsamı ve Alanları *
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {SCOPE_OPTIONS.map((opt) => {
                const checked = scopes.includes(opt.id)
                return (
                  <label
                    key={opt.id}
                    className={`flex items-center gap-3 p-3.5 rounded-xl border cursor-pointer transition ${
                      checked
                        ? 'border-navy bg-navy/5 text-navy font-bold'
                        : 'border-gray-200 hover:bg-gray-50 text-gray-700'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setScopes([...scopes, opt.id])
                        } else {
                          setScopes(scopes.filter((s) => s !== opt.id))
                        }
                      }}
                      className="rounded text-navy focus:ring-navy h-4 w-4"
                    />
                    <span className="text-sm">{opt.label}</span>
                  </label>
                )
              })}
            </div>

            {scopes.includes('OTHER') && (
              <div className="mt-3">
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Diğer Kapsam Detayı *
                </label>
                <input
                  type="text"
                  required
                  value={scopeOtherNote}
                  onChange={(e) => setScopeOtherNote(e.target.value)}
                  placeholder="Kapsamı belirtiniz..."
                  className="w-full rounded-xl border border-gray-300 p-2.5 text-sm"
                />
              </div>
            )}
          </div>

          {/* Remote Toggle */}
          <div className="flex items-center justify-between p-4 rounded-xl border border-gray-200 bg-gray-50/50">
            <div>
              <p className="text-sm font-bold text-navy">Uzaktan / Hibrit Staj (Remote)</p>
              <p className="text-xs text-gray-500 mt-0.5">
                Staj çalışmaları uzaktan veya çevrimiçi yürütülecekse işaretleyiniz (Başvuru Formuna uzaktan çalışma maddesi eklenir).
              </p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={isRemote}
                onChange={(e) => setIsRemote(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-navy" />
            </label>
          </div>

          {/* Paid Internship / İşsizlik Fonu Toggle */}
          <div className="flex items-center justify-between p-4 rounded-xl border border-gray-200 bg-gray-50/50">
            <div>
              <p className="text-sm font-bold text-navy">Ücretli Staj (İşletmeden Ücret Alınacak)</p>
              <p className="text-xs text-gray-500 mt-0.5">
                İşletme tarafından stajyer ücreti ödenecekse işaretleyiniz. 3308 sayılı kanun gereği ücretli stajlarda "İşsizlik Fonu Katkı Belgesi" yüklenmesi zorunludur.
              </p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                id="paid-internship-toggle"
                checked={isPaidInternship}
                onChange={(e) => setIsPaidInternship(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-navy" />
            </label>
          </div>
        </div>
      )}

      {/* STEP 3: Evrak Yükleme */}
      {step === 3 && (
        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm space-y-6 animate-in fade-in-50">
          <div className="border-b border-gray-100 pb-4">
            <h3 className="text-base font-bold text-navy">Adım 3: Zorunlu ve Ek Belgeler</h3>
            <p className="text-xs text-gray-500 mt-1">
              Bölümünüzün talep ettiği zorunlu evrakları yükleyiniz. PDF veya görsel formatında dosya yükleyebilirsiniz.
            </p>
          </div>

          {!internshipId ? (
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
              Evrak yükleyebilmek için lütfen önce "Taslak Olarak Kaydet" butonuna basarak başvuruyu oluşturunuz.
            </div>
          ) : (
            <div className="space-y-4">
              {docTypes.map((dt) => {
                const uploaded = uploadedDocs.find((d) => d.documentTypeId === dt.id)
                return (
                  <div
                    key={dt.id}
                    className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 rounded-xl border border-gray-200 bg-gray-50/50"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="text-sm font-bold text-navy">{dt.name}</h4>
                        {isDocTypeRequired(dt) ? (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800">
                            Zorunlu
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-gray-100 text-gray-600">
                            İsteğe Bağlı
                          </span>
                        )}
                      </div>
                      {dt.description && (
                        <p className="text-xs text-gray-500 mt-1">{dt.description}</p>
                      )}
                      {uploaded && (
                        <p className="text-xs text-emerald-700 font-semibold flex items-center gap-1 mt-1.5">
                          <FileText className="h-3.5 w-3.5" />
                          {uploaded.originalFilename} (v{uploaded.versionNumber})
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {uploaded ? (
                        <button
                          type="button"
                          onClick={() => deleteDocMutation.mutate(uploaded.id)}
                          disabled={deleteDocMutation.isPending}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-rose-200 bg-rose-50 text-xs font-semibold text-rose-700 hover:bg-rose-100 transition"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Sil
                        </button>
                      ) : null}

                      <label className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-gray-300 bg-white text-xs font-bold text-navy hover:bg-gray-50 transition cursor-pointer shadow-sm">
                        <Upload className="h-3.5 w-3.5" />
                        {uploaded ? 'Yenisini Yükle' : 'Dosya Seç & Yükle'}
                        <input
                          type="file"
                          accept=".pdf,image/png,image/jpeg"
                          className="hidden"
                          onChange={(e) => {
                            if (e.target.files?.[0]) {
                              uploadDocMutation.mutate({
                                docTypeId: dt.id,
                                file: e.target.files[0],
                              })
                            }
                          }}
                        />
                      </label>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}

      {/* Inline Error Message */}
      {submitError && (
        <div
          id="wizard-error-msg"
          className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700 whitespace-pre-line"
        >
          {submitError}
        </div>
      )}

      {/* Footer Navigation Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-5 rounded-2xl bg-white border border-gray-200 shadow-sm">
        <div>
          {step > 1 && (
            <button
              type="button"
              onClick={() => {
                setSubmitError(null)
                setStep((prev) => (prev - 1) as 1 | 2 | 3)
              }}
              className="px-4 py-2.5 rounded-xl border border-gray-300 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition"
            >
              Geri
            </button>
          )}
        </div>

        <div className="flex items-center gap-3">
          {/* Save Draft Button (Secondary) */}
          <button
            type="button"
            id="save-draft-btn"
            disabled={saveDraftMutation.isPending}
            onClick={() => saveDraftMutation.mutate()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-gray-300 bg-white text-sm font-semibold text-navy hover:bg-gray-50 transition shadow-sm"
          >
            <Save className="h-4 w-4" />
            {saveDraftMutation.isPending ? 'Kaydediliyor...' : 'Taslak Olarak Kaydet'}
          </button>

          {/* Next Step / Complete Application Button */}
          {step < 3 ? (
            <button
              type="button"
              id="wizard-next-btn"
              disabled={
                (step === 1 && !isStep1Valid) ||
                (step === 2 && !isStep2Valid)
              }
              onClick={handleNextStep}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-navy text-white text-sm font-bold hover:bg-navy-light disabled:opacity-40 transition shadow-sm"
            >
              İleri
            </button>
          ) : (
            <button
              type="button"
              id="submit-application-btn"
              disabled={
                !allRequiredDocsUploaded ||
                !isWorkingDaysValid ||
                submitApplicationMutation.isPending
              }
              onClick={() => submitApplicationMutation.mutate()}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-emerald-700 text-white text-sm font-bold hover:bg-emerald-800 disabled:opacity-40 transition shadow-md"
            >
              <Send className="h-4 w-4" />
              {submitApplicationMutation.isPending
                ? 'İletiliyor...'
                : 'Başvuruyu Tamamla & Gönder'}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
