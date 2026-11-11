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
import { useToast } from '../../../components/ui'
import type { StudentCompany, StudentInternshipDetail } from '../types'
import {
  createStudentApplicationDraft,
  deleteStudentApplicationDocument,
  fetchStudentApplicationCalendar,
  fetchStudentApplicationDocumentTypes,
  fetchStudentApplicationInternship,
  fetchStudentApplicationProfile,
  fetchStudentCompanies,
  saveStudentApplicationDraft,
  submitStudentApplication,
  uploadStudentApplicationDocument,
} from '../api/application'
import type {
  StudentApplicationCalendar,
  StudentApplicationDocumentType,
  StudentApplicationProfile,
} from '../api/application'
import {
  buildFilledStudentApplicationDraftPayload,
  buildStudentApplicationDraftPayload,
} from '../model/application-payload'
import { calculateApplicationWorkingDays } from '../model/application-working-days'
import { isRequiredApplicationDocument } from '../model/application-documents'
import { ApplicationCompanySection } from './ApplicationCompanySection'
import { ApplicationScheduleSection } from './ApplicationScheduleSection'
import {
  SupervisorInformationSection,
  type SupervisorInformation,
} from './SupervisorInformationSection'

interface ApplyWizardProps {
  existingInternshipId?: string | null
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
  const [supervisor, setSupervisor] = useState<SupervisorInformation>({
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
    queryFn: fetchStudentCompanies,
  })

  // Fetch calendar for holidays and active term to compute working days accurately
  const { data: calendarData } = useQuery<StudentApplicationCalendar>({
    queryKey: ['student', 'calendar'],
    queryFn: fetchStudentApplicationCalendar,
  })

  // Fetch document types
  const { data: docTypes = [] } = useQuery<StudentApplicationDocumentType[]>({
    queryKey: ['student', 'document-types'],
    queryFn: async () => (await fetchStudentApplicationDocumentTypes())
      .filter((documentType) => documentType.source === 'EXTERNAL_UPLOAD'),
  })

  // Fetch student profile for department min/max internship days
  const { data: studentProfile } = useQuery<StudentApplicationProfile>({
    queryKey: ['student', 'profile'],
    queryFn: fetchStudentApplicationProfile,
  })

  const minInternshipDays = studentProfile?.minInternshipDays ?? 20
  const maxInternshipDays = studentProfile?.maxInternshipDays ?? 60

  // Fetch existing internship if ID provided
  const { data: existingData } = useQuery<StudentInternshipDetail>({
    queryKey: ['student', 'internship', internshipId],
    queryFn: async () => {
      if (!internshipId) throw new Error('No ID')
      return fetchStudentApplicationInternship(internshipId)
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
    return calculateApplicationWorkingDays(startDate, endDate, calendarData?.holidays || [])
  }, [startDate, endDate, calendarData])

  const isWorkingDaysValid =
    calculatedWorkingDays >= minInternshipDays && calculatedWorkingDays <= maxInternshipDays

  // Create / Update Draft Mutation (sends only currently filled fields)
  const saveDraftMutation = useMutation({
    mutationFn: async () => {
      setSubmitError(null)
      const payload = buildFilledStudentApplicationDraftPayload({
        supervisor,
        startDate,
        endDate,
        scopes,
        scopeOtherNote,
        isRemote,
        isPaidInternship,
        companyMode,
        selectedCompanyId,
        newCompany,
      })
      return saveStudentApplicationDraft(internshipId, payload)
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
        const payload = buildStudentApplicationDraftPayload({
          supervisor,
          startDate,
          endDate,
          scopes,
          scopeOtherNote,
          isRemote,
          companyMode,
          selectedCompanyId,
          newCompany,
        })
        const draft = await createStudentApplicationDraft(payload)
        activeId = draft.id
        setInternshipId(activeId)
      }
      return submitStudentApplication(activeId)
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
        const payload = buildStudentApplicationDraftPayload({
          supervisor,
          startDate,
          endDate,
          scopes,
          scopeOtherNote,
          isRemote,
          companyMode,
          selectedCompanyId,
          newCompany,
        })
        const draft = await createStudentApplicationDraft(payload)
        activeId = draft.id
        setInternshipId(activeId)
      }
      return uploadStudentApplicationDocument(activeId, docTypeId, file)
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
      await deleteStudentApplicationDocument(internshipId, docId)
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
  const uploadedDocs = existingData?.documents || []
  const uploadedDocTypeIds = new Set(uploadedDocs.map((d) => d.documentTypeId))
  const requiredDocTypes = docTypes.filter((documentType) =>
    isRequiredApplicationDocument(documentType, isPaidInternship),
  )
  const allRequiredDocsUploaded =
    requiredDocTypes.length === 0 ||
    requiredDocTypes.every((req) => uploadedDocTypeIds.has(req.id))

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

          <ApplicationCompanySection
            companyMode={companyMode}
            onCompanyModeChange={setCompanyMode}
            companies={companies}
            selectedCompanyId={selectedCompanyId}
            onSelectedCompanyChange={setSelectedCompanyId}
            companySearch={companySearch}
            onCompanySearchChange={setCompanySearch}
            newCompany={newCompany}
            onNewCompanyChange={setNewCompany}
          />

          <SupervisorInformationSection supervisor={supervisor} onChange={setSupervisor} />
        </div>
      )}

      {/* STEP 2: Tarih ve Kapsam */}
      {step === 2 && (
        <ApplicationScheduleSection
          startDate={startDate}
          onStartDateChange={setStartDate}
          endDate={endDate}
          onEndDateChange={setEndDate}
          activeTerm={activeTerm}
          isDateWithinTerm={isDateWithinTerm}
          calculatedWorkingDays={calculatedWorkingDays}
          isWorkingDaysValid={isWorkingDaysValid}
          minInternshipDays={minInternshipDays}
          maxInternshipDays={maxInternshipDays}
          scopes={scopes}
          onScopesChange={setScopes}
          scopeOtherNote={scopeOtherNote}
          onScopeOtherNoteChange={setScopeOtherNote}
          isRemote={isRemote}
          onRemoteChange={setIsRemote}
          isPaidInternship={isPaidInternship}
          onPaidInternshipChange={setIsPaidInternship}
        />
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
                        {isRequiredApplicationDocument(dt, isPaidInternship) ? (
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
