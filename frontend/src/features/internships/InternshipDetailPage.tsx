import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  Badge,
  Button,
  ErrorState,
  Input,
  LoadingState,
  PageHeader,
  Panel,
} from '../../components/ui'
import type { UserRole } from '../auth/auth.types'
import { EmployerEvaluationPanel } from '../evaluations/components/EmployerEvaluationPanel'
import { DocumentTitle } from '../../routes/pages'
import { calculateWorkingDays } from './api/internships'
import { InternshipReadOnlyResults } from './components/InternshipReadOnlyResults'
import { DailyLogPanel } from './components/DailyLogPanel'
import {
  canManageEmployerEvaluation,
  canRoleViewDailyLogs,
  getDailyLogEditPolicy,
} from './internship-access'
import {
  useCompanies,
  useCreateDailyLog,
  useDailyLogs,
  useEmployerEvaluation,
  useFinalGrade,
  useInternship,
  useUpdateDailyLog,
} from './internship.queries'
import { groupDailyLogs } from './model/daily-logs'
import { internshipStatusLabels } from './internship.types'

interface InternshipDetailPageProps {
  role: UserRole
}

export function InternshipDetailPage({ role }: InternshipDetailPageProps) {
  const { id } = useParams<{ id: string }>()
  const detail = useInternship(id)
  const companies = useCompanies(role !== 'ADMINISTRATIVE')
  const canLoadDailyLogs =
    role === 'STUDENT' ||
    Boolean(
      detail.data && canRoleViewDailyLogs(role, detail.data.status),
    )
  const logs = useDailyLogs(id, canLoadDailyLogs)
  const hasFinalResults = Boolean(
    detail.data && ['GRADED', 'COMPLETED'].includes(detail.data.status),
  )
  const evaluation = useEmployerEvaluation(
    id,
    role === 'STUDENT' && hasFinalResults,
  )
  const finalGrade = useFinalGrade(id, role === 'STUDENT' && hasFinalResults)

  const [editingLogId, setEditingLogId] = useState<string | null>(null)
  const [logDate, setLogDate] = useState('')
  const [content, setContent] = useState('')
  const [workingDays, setWorkingDays] = useState<number | null>(null)
  const [range, setRange] = useState({ startDate: '', endDate: '' })
  const [selectedLogDate, setSelectedLogDate] = useState('')

  const createLog = useCreateDailyLog(id ?? '')
  const updateLog = useUpdateDailyLog(id ?? '')

  if (detail.isLoading) {
    return (
      <>
        <DocumentTitle title="Staj detayı" />
        <LoadingState label="Staj detayı yükleniyor" />
      </>
    )
  }

  if (detail.isError || !detail.data) {
    return (
      <>
        <DocumentTitle title="Staj detayı" />
        <ErrorState
          title="Staj bulunamadı"
          message="Staj bilgileri yüklenirken bir sorun oluştu."
          onRetry={() => void detail.refetch()}
        />
      </>
    )
  }

  const item = detail.data
  const companyName =
    item.companyName ??
    item.company?.name ??
    companies.data?.find((company) => company.id === item.companyId)?.name
  const { canEdit: canEditLogs, description: logsDescription } =
    getDailyLogEditPolicy(role, item.status)
  const logsRestricted =
    role === 'ACADEMIC' && !canRoleViewDailyLogs(role, item.status)
  const groupedLogs = groupDailyLogs(logs.data ?? [])
  const activeLogDay =
    groupedLogs.find((day) => day.date === selectedLogDate) ?? groupedLogs[0]

  return (
    <>
      <DocumentTitle title="Staj detayı" />
      <PageHeader
        title={companyName ?? 'Staj detayı'}
        description="Staj başvurusu, belgeler ve günlük kayıtlar."
        backHref="/internships"
        backLabel="Staj listesine dön"
        actions={
          <div className="flex flex-wrap gap-2">
            <Link
              className="rounded-md border border-navy px-3 py-2 text-sm font-semibold text-navy hover:bg-gray-50"
              to={`/internships/${id}/documents`}
            >
              Belgeler
            </Link>
            <Link
              className="rounded-md border border-navy px-3 py-2 text-sm font-semibold text-navy hover:bg-gray-50"
              to={`/internships/${id}/application-form`}
            >
              Başvuru formu
            </Link>
            {['STUDENT', 'ACADEMIC'].includes(role) &&
            ['EVALUATION', 'GRADED', 'COMPLETED'].includes(item.status) ? (
              <Link
                className="rounded-md border border-navy px-3 py-2 text-sm font-semibold text-navy hover:bg-gray-50"
                to={`/internships/${id}/staj-defteri`}
              >
                Staj defteri
              </Link>
            ) : null}
            {role === 'ACADEMIC' &&
            ['EVALUATION', 'GRADED', 'COMPLETED'].includes(item.status) ? (
              <Link
                className="rounded-md border border-navy px-3 py-2 text-sm font-semibold text-navy hover:bg-gray-50"
                to={`/internships/${id}/sicil-fisi`}
              >
                Sicil fişi
              </Link>
            ) : null}
            {role === 'ACADEMIC' && item.status === 'EVALUATION' ? (
              <Link
                className="rounded-md bg-red px-3 py-2 text-sm font-semibold text-white hover:bg-red/90"
                to={`/scoring/${id}`}
              >
                Akademik puan
              </Link>
            ) : null}
          </div>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[1fr_1.5fr]">
        <Panel title="Başvuru özeti">
          <dl className="grid gap-3 text-sm">
            <div>
              <dt className="text-xs uppercase tracking-wide text-gray-500">
                Durum
              </dt>
              <dd className="mt-1">
                <Badge variant="info">
                  {internshipStatusLabels[item.status] ?? item.status}
                </Badge>
              </dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-gray-500">
                Tarih aralığı
              </dt>
              <dd className="mt-1 font-semibold text-navy">
                {item.startDate} — {item.endDate}
              </dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-gray-500">
                Kurum
              </dt>
              <dd className="mt-1">{companyName ?? '—'}</dd>
            </div>
          </dl>
        </Panel>

        <DailyLogPanel
          description={logsDescription}
          restricted={logsRestricted}
          isLoading={logs.isLoading}
          isError={logs.isError}
          onRetry={() => void logs.refetch()}
          days={groupedLogs}
          activeDay={activeLogDay}
          canEdit={canEditLogs}
          editingLogId={editingLogId}
          logDate={logDate}
          content={content}
          isSaving={createLog.isPending || updateLog.isPending}
          onSelectDate={setSelectedLogDate}
          onEdit={(entry) => {
            setEditingLogId(entry.id)
            setLogDate(entry.logDate)
            setContent(entry.content)
          }}
          onLogDateChange={setLogDate}
          onContentChange={setContent}
          onSubmit={() => {
            if (editingLogId) {
              void updateLog
                .mutateAsync({ id: editingLogId, logDate, content })
                .then(() => {
                  setEditingLogId(null)
                  setLogDate('')
                  setContent('')
                })
            } else {
              void createLog.mutateAsync({ logDate, content }).then(() => {
                setLogDate('')
                setContent('')
              })
            }
          }}
          onCancel={() => {
            setEditingLogId(null)
            setLogDate('')
            setContent('')
          }}
        />
      </div>

      {role === 'STUDENT' ? (
        <Panel
          className="mt-4"
          title="Çalışma günü hesapla"
          description="Staj tarih aralığınız için resmi tatilleri dikkate alarak çalışma gününü hesaplayın."
        >
          <div className="grid gap-3 sm:grid-cols-[12rem_12rem_auto] sm:items-end">
            <Input
              label="Başlangıç"
              type="date"
              value={range.startDate}
              onChange={(event) =>
                setRange({ ...range, startDate: event.target.value })
              }
            />
            <Input
              label="Bitiş"
              type="date"
              value={range.endDate}
              onChange={(event) =>
                setRange({ ...range, endDate: event.target.value })
              }
            />
            <Button
              onClick={() =>
                void calculateWorkingDays(range).then((result) =>
                  setWorkingDays(result.totalDays),
                )
              }
            >
              Hesapla
            </Button>
          </div>
          {workingDays !== null ? (
            <p
              className="mt-3 text-sm font-semibold text-navy"
              role="status"
            >
              Toplam çalışma günü: {workingDays}
            </p>
          ) : null}
        </Panel>
      ) : null}

      {role === 'STUDENT' && hasFinalResults ? (
        <InternshipReadOnlyResults
          evaluation={evaluation}
          finalGrade={finalGrade}
        />
      ) : null}

      {canManageEmployerEvaluation(role, item.status) ? (
        <EmployerEvaluationPanel internshipId={id ?? ''} />
      ) : null}
    </>
  )
}
