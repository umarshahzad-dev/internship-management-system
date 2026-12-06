import type { RefObject } from 'react'
import { AlertCircle, AlertTriangle, CheckCircle2, Paperclip, Save, Trash2, Upload } from 'lucide-react'
import type { ExpectedWorkingDay } from '../types'
import { getStudentDailyLogAttachmentUrl } from '../api/logbook'

interface StudentLogbookDayEditorProps {
  day: ExpectedWorkingDay | undefined
  isEditable: boolean
  department: string
  content: string
  selectedFile: File | null
  fileInputRef: RefObject<HTMLInputElement | null>
  isSaving: boolean
  onDepartmentChange: (value: string) => void
  onContentChange: (value: string) => void
  onFileSelect: (file: File) => void
  onClearFile: () => void
  onOpenFilePicker: () => void
  onSave: () => void
}

export function StudentLogbookDayEditor({
  day,
  isEditable,
  department,
  content,
  selectedFile,
  fileInputRef,
  isSaving,
  onDepartmentChange,
  onContentChange,
  onFileSelect,
  onClearFile,
  onOpenFilePicker,
  onSave,
}: StudentLogbookDayEditorProps) {
  return (
    <div className="md:col-span-8 lg:col-span-9 p-6 flex flex-col justify-between">
      {day ? (
        <div className="space-y-5">
          {/* Day Header */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 pb-4">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-bold text-navy">
                  Gün {day.dayNumber}:{' '}
                  {new Date(day.date).toLocaleDateString('tr-TR', {
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                    weekday: 'long',
                  })}
                </h3>
                {day.isFilled ? (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
                    <CheckCircle2 className="h-3 w-3" />
                    Dolduruldu
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-gray-100 text-gray-600">
                    Boş
                  </span>
                )}
              </div>
              <p className="text-xs text-gray-500 mt-0.5">
                Bu tarihte kurumda yürüttüğünüz çalışmaları özetleyiniz.
              </p>
            </div>

            {day.isRevisionFlagged && (
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-bold bg-rose-100 text-rose-900 border border-rose-200">
                <AlertTriangle className="h-4 w-4 text-rose-600" />
                Komisyon Revizyon İstedi
              </span>
            )}
          </div>

          {/* Revision note banner for this specific day */}
          {day.revisionNote && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-900 flex items-start gap-2.5">
              <AlertCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold">Komisyonun Bu Gün İçin Notu:</span>{' '}
                {day.revisionNote}
              </div>
            </div>
          )}

          {/* Form fields */}
          <div className="space-y-4">
            <div>
              <label
                htmlFor="day-department"
                className="block text-xs font-bold uppercase tracking-wider text-gray-700 mb-1.5"
              >
                Çalışılan Departman / Birim
              </label>
              <input
                id="day-department"
                type="text"
                disabled={!isEditable}
                value={department}
                onChange={(event) => onDepartmentChange(event.target.value)}
                placeholder="Örn: Ar-Ge Merkezi, Yazılım Geliştirme, Sistem Yönetimi..."
                className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:border-navy focus:outline-none focus:ring-1 focus:ring-navy disabled:bg-gray-50 disabled:text-gray-500"
              />
            </div>

            <div>
              <label
                htmlFor="day-content"
                className="block text-xs font-bold uppercase tracking-wider text-gray-700 mb-1.5"
              >
                Yapılan İşler ve Kazanımlar
              </label>
              <textarea
                id="day-content"
                rows={6}
                disabled={!isEditable}
                value={content}
                onChange={(event) => onContentChange(event.target.value)}
                placeholder="Bugün gerçekleştirdiğiniz görevler, incelenen teknolojiler, karşılaşılan problemler ve çözümleri detaylandırınız..."
                className="w-full rounded-xl border border-gray-300 p-3.5 text-sm text-gray-900 placeholder:text-gray-400 focus:border-navy focus:outline-none focus:ring-1 focus:ring-navy disabled:bg-gray-50 disabled:text-gray-500"
              />
            </div>

            {/* File Attachment */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-700 mb-1.5">
                Ek Belge / Ekran Görüntüsü (İsteğe Bağlı, Maks. 5MB)
              </label>
              <div className="flex flex-wrap items-center gap-3">
                {(day.attachmentStorageKey || day.attachmentUrl) && (
                  <a
                    href={day.attachmentUrl || getStudentDailyLogAttachmentUrl(day.id)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-navy/10 text-xs text-navy font-semibold border border-navy/20 hover:bg-navy/20 transition shadow-sm"
                  >
                    <Paperclip className="h-3.5 w-3.5 text-navy" />
                    Kayıtlı Ek Dosyayı Görüntüle / İndir
                  </a>
                )}

                {selectedFile && (
                  <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-blue-50 text-xs text-blue-900 font-medium border border-blue-200">
                    <Paperclip className="h-3.5 w-3.5 text-blue-600" />
                    {selectedFile.name} ({(selectedFile.size / 1024).toFixed(0)} KB)
                    <button
                      type="button"
                      onClick={onClearFile}
                      className="text-blue-500 hover:text-blue-800"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </span>
                )}

                {isEditable && (
                  <>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".pdf,image/png,image/jpeg"
                      onChange={(event) => {
                        if (event.target.files?.[0]) {
                          onFileSelect(event.target.files[0])
                        }
                      }}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={onOpenFilePicker}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-gray-300 bg-white text-xs font-semibold text-gray-700 hover:bg-gray-50 transition shadow-sm"
                    >
                      <Upload className="h-3.5 w-3.5" />
                      {day.attachmentStorageKey ? 'Dosyayı Değiştir' : 'Dosya Ekle'}
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex h-full items-center justify-center text-sm text-gray-400">
          Lütfen sol menüden bir gün seçiniz.
        </div>
      )}

      {/* Action footer for the day */}
      <div className="flex items-center justify-between border-t border-gray-100 pt-4 mt-6">
        <span className="text-xs text-gray-500">
          {isEditable
            ? 'Değişikliklerin kaydedilmesi için Kaydet butonuna basınız.'
            : 'Bu gün salt okunur durumdadır.'}
        </span>

        {isEditable && (
          <button
            type="button"
            id="save-daily-log-btn"
            disabled={isSaving || !content.trim()}
            onClick={onSave}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-navy text-white text-sm font-semibold hover:bg-navy-light disabled:opacity-50 transition shadow-sm"
          >
            <Save className="h-4 w-4" />
            {isSaving ? 'Kaydediliyor...' : 'Günü Kaydet'}
          </button>
        )}
      </div>
    </div>
  )
}
