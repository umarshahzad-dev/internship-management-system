import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  finalizeEvaluation,
  requestEvaluationRevision,
  resendEmployerEvaluationLink,
  submitManualEvaluation,
} from '../api'
import { useToast } from '../../../components/ui/useToast'

export function useAcademicEvaluationActions(
  selectedInternshipId: string | null,
  onClearSelection: () => void,
) {
  const queryClient = useQueryClient()
  const { addToast } = useToast()

  const [confirmModal, setConfirmModal] = useState<{
    open: boolean
    type: 'PASS' | 'FAIL'
  }>({ open: false, type: 'PASS' })
  const [confirmNote, setConfirmNote] = useState('')

  const [revisionModal, setRevisionModal] = useState(false)
  const [revisionReason, setRevisionReason] = useState('')

  const [manualEvalModal, setManualEvalModal] = useState(false)
  const [manualEmployerName, setManualEmployerName] = useState('')
  const [manualOverrideReason, setManualOverrideReason] = useState('')
  const [manualGrades, setManualGrades] = useState<Record<string, string>>({
    attendance: 'A',
    effort: 'A',
    timeliness: 'A',
    conduct: 'A',
    teamwork: 'A',
    ethics: 'A',
    self_improvement: 'A',
  })
  const [manualFileBase64, setManualFileBase64] = useState<string | null>(null)
  const [manualFileName, setManualFileName] = useState('')

  const finalizeMutation = useMutation({
    mutationFn: async ({ result, note }: { result: 'PASS' | 'FAIL'; note?: string }) => {
      if (!selectedInternshipId) return
      await finalizeEvaluation(selectedInternshipId, result, note)
    },
    onSuccess: (_, vars) => {
      addToast({
        title: 'Değerlendirme Tamamlandı',
        message: `Staj başarıyla ${vars.result === 'PASS' ? 'GEÇTİ (Onaylandı)' : 'KALDI (Reddedildi)'} olarak kesinleştirildi.`,
        variant: 'success',
      })
      void queryClient.invalidateQueries({ queryKey: ['academic'] })
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] })
      setConfirmModal({ open: false, type: 'PASS' })
      setConfirmNote('')
      onClearSelection()
    },
    onError: (err) => {
      addToast({ title: 'Hata', message: err.message || 'Kesinleştirme işlemi yapılamadı.', variant: 'error' })
    },
  })

  const revisionMutation = useMutation({
    mutationFn: async (reason: string) => {
      if (!selectedInternshipId) return
      await requestEvaluationRevision(selectedInternshipId, reason)
    },
    onSuccess: () => {
      addToast({
        title: 'Düzeltme İstendi',
        message: 'Staj defteri günlük kayıtları öğrencinin düzenlemesine açıldı.',
        variant: 'success',
      })
      queryClient.invalidateQueries({ queryKey: ['academic', 'evaluations'] })
      queryClient.invalidateQueries({ queryKey: ['academic', 'dashboard'] })
      queryClient.invalidateQueries({ queryKey: ['academic', 'evaluation-detail', selectedInternshipId] })
      setRevisionModal(false)
      setRevisionReason('')
      onClearSelection()
    },
    onError: (err) => {
      addToast({ title: 'Hata', message: err.message || 'Revizyon talebi gönderilemedi.', variant: 'error' })
    },
  })

  const resendLinkMutation = useMutation({
    mutationFn: async () => {
      if (!selectedInternshipId) return
      return resendEmployerEvaluationLink(selectedInternshipId)
    },
    onSuccess: (res) => {
      addToast({ title: 'Bağlantı Gönderildi', message: res?.message || 'İşveren değerlendirme linki yenilendi.', variant: 'success' })
    },
    onError: (err) => {
      addToast({ title: 'Hata', message: err.message || 'Link gönderilemedi.', variant: 'error' })
    },
  })

  const manualEvalMutation = useMutation({
    mutationFn: async () => {
      if (!selectedInternshipId) return
      const formattedGrades: Record<string, { letter: string }> = {}
      for (const [key, value] of Object.entries(manualGrades)) {
        formattedGrades[key] = { letter: value }
      }

      await submitManualEvaluation(selectedInternshipId, {
        employerName: manualEmployerName.trim(),
        grades: formattedGrades,
        scannedPdfBase64: manualFileBase64 || undefined,
        ...(manualOverrideReason.trim() ? { overrideReason: manualOverrideReason.trim() } : {}),
      })
    },
    onSuccess: () => {
      addToast({ title: 'Sicil Fişi Kaydedildi', message: 'Elden teslim sicil fişi ve notlar sisteme aktarıldı.', variant: 'success' })
      queryClient.invalidateQueries({ queryKey: ['academic', 'evaluation-detail', selectedInternshipId] })
      queryClient.invalidateQueries({ queryKey: ['academic', 'evaluations'] })
      setManualEvalModal(false)
      setManualEmployerName('')
      setManualOverrideReason('')
      setManualFileBase64(null)
      setManualFileName('')
    },
    onError: (err) => {
      addToast({ title: 'Hata', message: err.message || 'Sicil fişi kaydedilemedi.', variant: 'error' })
    },
  })

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return
    if (file.type !== 'application/pdf') {
      addToast({ title: 'Geçersiz Dosya', message: 'Yalnızca PDF dosyası yükleyebilirsiniz.', variant: 'error' })
      return
    }
    if (file.size > 10 * 1024 * 1024) {
      addToast({ title: 'Dosya Boyutu Büyük', message: 'Belge en fazla 10MB olabilir.', variant: 'error' })
      return
    }

    setManualFileName(file.name)
    const reader = new FileReader()
    reader.onload = () => {
      setManualFileBase64(reader.result as string)
    }
    reader.readAsDataURL(file)
  }

  return {
    confirmModal,
    setConfirmModal,
    confirmNote,
    setConfirmNote,
    revisionModal,
    setRevisionModal,
    revisionReason,
    setRevisionReason,
    manualEvalModal,
    setManualEvalModal,
    manualEmployerName,
    setManualEmployerName,
    manualOverrideReason,
    setManualOverrideReason,
    manualGrades,
    setManualGrades,
    manualFileName,
    handleFileUpload,
    finalizeMutation,
    revisionMutation,
    resendLinkMutation,
    manualEvalMutation,
  }
}
