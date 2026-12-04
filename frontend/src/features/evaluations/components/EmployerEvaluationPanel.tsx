import { useState } from 'react'
import { Panel } from '../../../components/ui/Panel'
import { Button } from '../../../components/ui/Button'
import { Input } from '../../../components/ui/Input'
import { Select } from '../../../components/ui/Select'
import { Textarea } from '../../../components/ui/Textarea'
import { FileUpload } from '../../../components/ui/FileUpload'
import { requestEmployerEvaluationLink, submitManualEmployerEvaluation } from '../api/employer-evaluation-panel'
import { normalizeApiError } from '../../../lib/api'
import { employerEvaluationCriteria } from '../model/evaluation-criteria'

interface Props {
  internshipId: string
  onEvaluationSubmitted?: () => void
}

const letters = ['A', 'B', 'C', 'D', 'E']

function encodeBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer)
  const chunkSize = 0x8000
  let binary = ''
  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + chunkSize))
  }
  return btoa(binary)
}

export function EmployerEvaluationPanel({ internshipId, onEvaluationSubmitted }: Props) {
  const [link, setLink] = useState<string | null>(null)
  const [employerName, setEmployerName] = useState('')
  const [grades, setGrades] = useState<Record<string, string>>({})
  const [comments, setComments] = useState('')
  const [scannedFile, setScannedFile] = useState<File | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [generatingLink, setGeneratingLink] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const complete = employerEvaluationCriteria.every(([key]) => grades[key])

  const generateLink = async () => {
    try {
      setError(null)
      setGeneratingLink(true)
      const data = await requestEmployerEvaluationLink(internshipId)
      setLink(data.link || `${window.location.origin}/employer/evaluate/${data.token || ''}`)
    } catch (e: unknown) {
      setError(normalizeApiError(e).message)
    } finally {
      setGeneratingLink(false)
    }
  }

  const submitManual = async () => {
    try {
      setError(null)
      setSubmitting(true)
      let scannedPdfBase64: string | undefined
      if (scannedFile) {
        const buffer = await scannedFile.arrayBuffer()
        scannedPdfBase64 = encodeBufferToBase64(buffer)
      }
      const gradePayload: Record<string, { letter: string }> = {}
      for (const [key] of employerEvaluationCriteria) {
        gradePayload[key] = { letter: grades[key] }
      }

      await submitManualEmployerEvaluation(internshipId, {
        employerName,
        grades: gradePayload,
        comments: comments || undefined,
        scannedPdfBase64,
      })
      onEvaluationSubmitted?.()
    } catch (e: unknown) {
      setError(normalizeApiError(e).message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Panel
      className="mt-4"
      title="İşveren değerlendirmesi"
      description="Bağlantı oluşturun veya yedi kriterli değerlendirmeyi manuel kaydedin."
    >
      <div className="flex flex-wrap gap-2">
        <Button loading={generatingLink} disabled={generatingLink || submitting} onClick={() => void generateLink()}>
          Değerlendirme bağlantısı oluştur
        </Button>
        {link ? (
          <a className="self-center text-sm font-semibold text-navy underline" href={link}>
            {link}
          </a>
        ) : null}
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <Input
          label="İşveren adı"
          value={employerName}
          onChange={(event) => setEmployerName(event.target.value)}
        />
        {employerEvaluationCriteria.map(([key, label]) => (
          <Select
            key={key}
            label={label}
            value={grades[key] ?? ''}
            onChange={(event) => setGrades({ ...grades, [key]: event.target.value })}
            options={letters.map((letter) => ({ value: letter, label: letter }))}
            placeholder="Not seçin"
          />
        ))}
        <Textarea
          label="Yorumlar (isteğe bağlı)"
          value={comments}
          onChange={(event) => setComments(event.target.value)}
        />
        <FileUpload
          label="Taranmış sicil fişi (isteğe bağlı)"
          accept=".pdf,.jpg,.png"
          onFilesSelected={(files) => setScannedFile(files[0] ?? null)}
        />
      </div>
      <Button
        className="mt-3"
        variant="outline"
        loading={submitting}
        disabled={!complete || !employerName.trim() || submitting || generatingLink}
        onClick={() => void submitManual()}
      >
        Manuel değerlendirmeyi kaydet
      </Button>
      {!complete ? (
        <p className="mt-2 text-xs text-gray-500">Kayıt için yedi kriterin tamamını puanlayın.</p>
      ) : null}
      {error ? (
        <p className="mt-2 text-sm text-red" role="alert">
          {error}
        </p>
      ) : null}
    </Panel>
  )
}
