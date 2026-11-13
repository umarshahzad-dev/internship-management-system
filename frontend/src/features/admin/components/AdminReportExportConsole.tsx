import {
  Building2,
  Download,
  FileSpreadsheet,
  FileText,
  GraduationCap,
  Users,
} from 'lucide-react'
import { Button } from '../../../components/ui'
import type { DepartmentOption } from '../api'
import type { AdminReportExportType, AdminReportFormat } from '../model/report-export'
export type { AdminReportExportType, AdminReportFormat } from '../model/report-export'

interface AdminReportExportConsoleProps {
  exportType: AdminReportExportType
  format: AdminReportFormat
  departmentId: string
  status: string
  userRole: string
  departments: DepartmentOption[]
  isExporting: boolean
  onExportTypeChange: (value: AdminReportExportType) => void
  onFormatChange: (value: AdminReportFormat) => void
  onDepartmentChange: (value: string) => void
  onStatusChange: (value: string) => void
  onUserRoleChange: (value: string) => void
  onExport: () => void
}

export function AdminReportExportConsole({
  exportType,
  format,
  departmentId,
  status,
  userRole,
  departments,
  isExporting,
  onExportTypeChange,
  onFormatChange,
  onDepartmentChange,
  onStatusChange,
  onUserRoleChange,
  onExport,
}: AdminReportExportConsoleProps) {
  return (
    <div className="space-y-6">
      <div>
        <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 mb-2">
          Dışa Aktarılacak Kapsam
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <button
            type="button"
            id="export-type-all"
            onClick={() => onExportTypeChange('all')}
            className={`p-4 rounded-xl border text-left transition flex items-start gap-3 ${
              exportType === 'all'
                ? 'border-navy bg-navy/5 ring-2 ring-navy'
                : 'border-gray-200 bg-white hover:bg-gray-50'
            }`}
          >
            <FileSpreadsheet
              className={`h-5 w-5 mt-0.5 shrink-0 ${exportType === 'all' ? 'text-navy' : 'text-gray-400'}`}
            />
            <div>
              <div className="text-sm font-bold text-navy">Tüm Veriler</div>
              <div className="text-xs text-gray-500 mt-0.5">
                Stajlar, Kullanıcılar ve Firmalar (3 Sayfalı Konsolide Excel)
              </div>
            </div>
          </button>

          <button
            type="button"
            id="export-type-internships"
            onClick={() => onExportTypeChange('internships')}
            className={`p-4 rounded-xl border text-left transition flex items-start gap-3 ${
              exportType === 'internships'
                ? 'border-navy bg-navy/5 ring-2 ring-navy'
                : 'border-gray-200 bg-white hover:bg-gray-50'
            }`}
          >
            <GraduationCap
              className={`h-5 w-5 mt-0.5 shrink-0 ${exportType === 'internships' ? 'text-navy' : 'text-gray-400'}`}
            />
            <div>
              <div className="text-sm font-bold text-navy">Sadece Stajlar</div>
              <div className="text-xs text-gray-500 mt-0.5">
                Tüm staj başvuruları, durumları ve akademik notları
              </div>
            </div>
          </button>

          <button
            type="button"
            id="export-type-users"
            onClick={() => onExportTypeChange('users')}
            className={`p-4 rounded-xl border text-left transition flex items-start gap-3 ${
              exportType === 'users'
                ? 'border-navy bg-navy/5 ring-2 ring-navy'
                : 'border-gray-200 bg-white hover:bg-gray-50'
            }`}
          >
            <Users
              className={`h-5 w-5 mt-0.5 shrink-0 ${exportType === 'users' ? 'text-navy' : 'text-gray-400'}`}
            />
            <div>
              <div className="text-sm font-bold text-navy">Sadece Kullanıcılar</div>
              <div className="text-xs text-gray-500 mt-0.5">
                Öğrenci, akademisyen ve idari personel listesi
              </div>
            </div>
          </button>

          <button
            type="button"
            id="export-type-companies"
            onClick={() => onExportTypeChange('companies')}
            className={`p-4 rounded-xl border text-left transition flex items-start gap-3 ${
              exportType === 'companies'
                ? 'border-navy bg-navy/5 ring-2 ring-navy'
                : 'border-gray-200 bg-white hover:bg-gray-50'
            }`}
          >
            <Building2
              className={`h-5 w-5 mt-0.5 shrink-0 ${exportType === 'companies' ? 'text-navy' : 'text-gray-400'}`}
            />
            <div>
              <div className="text-sm font-bold text-navy">Sadece Firmalar</div>
              <div className="text-xs text-gray-500 mt-0.5">
                Kayıtlı şirketler, vergi no, SGK no ve iletişim
              </div>
            </div>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 p-4 rounded-xl bg-gray-50 border border-gray-200">
        <div>
          <label className="block text-xs font-semibold text-gray-600 uppercase tracking-wide mb-1">
            Format
          </label>
          <div className="flex rounded-lg border border-gray-300 bg-white p-1">
            <button
              type="button"
              id="format-xlsx-btn"
              onClick={() => onFormatChange('xlsx')}
              className={`flex-1 py-1.5 text-xs font-bold rounded-md transition flex items-center justify-center gap-1.5 ${
                format === 'xlsx' || exportType === 'all'
                  ? 'bg-navy text-white shadow-xs'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              Excel (.xlsx)
            </button>
            <button
              type="button"
              id="format-csv-btn"
              disabled={exportType === 'all'}
              onClick={() => onFormatChange('csv')}
              className={`flex-1 py-1.5 text-xs font-bold rounded-md transition flex items-center justify-center gap-1.5 ${
                format === 'csv' && exportType !== 'all'
                  ? 'bg-navy text-white shadow-xs'
                  : exportType === 'all'
                    ? 'text-gray-300 cursor-not-allowed'
                    : 'text-gray-600 hover:bg-gray-100'
              }`}
              title={
                exportType === 'all'
                  ? 'Tüm veriler çok sayfalı olduğu için sadece XLSX formatında indirilebilir'
                  : ''
              }
            >
              <FileText className="h-3.5 w-3.5" />
              CSV (.csv)
            </button>
          </div>
          {exportType === 'all' && (
            <p className="text-[11px] text-gray-400 mt-1">
              3 sayfa konsolide Excel için zorunlu
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="filter-department"
            className="block text-xs font-semibold text-gray-600 uppercase tracking-wide mb-1"
          >
            Bölüm Filtresi
          </label>
          <select
            id="filter-department"
            value={departmentId}
            onChange={(event) => onDepartmentChange(event.target.value)}
            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs text-navy focus:border-navy focus:ring-1 focus:ring-navy"
          >
            <option value="">Tüm Üniversite (Tüm Bölümler)</option>
            {departments.map((department) => (
              <option key={department.id} value={department.id}>
                {department.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="filter-status"
            className="block text-xs font-semibold text-gray-600 uppercase tracking-wide mb-1"
          >
            Staj Durumu
          </label>
          <select
            id="filter-status"
            value={status}
            disabled={exportType === 'users' || exportType === 'companies'}
            onChange={(event) => onStatusChange(event.target.value)}
            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs text-navy focus:border-navy focus:ring-1 focus:ring-navy disabled:bg-gray-100 disabled:text-gray-400"
          >
            <option value="">Tüm Durumlar</option>
            <option value="DRAFT">Taslak</option>
            <option value="PENDING_EMPLOYER">İşveren Onayı Bekliyor</option>
            <option value="PENDING_COMMISSION">Komisyon Onayı Bekliyor</option>
            <option value="APPROVED_PENDING_SGK">SGK Bekliyor</option>
            <option value="ONGOING">Devam Ediyor</option>
            <option value="EVALUATION">Değerlendirme</option>
            <option value="COMPLETED">Tamamlandı</option>
            <option value="REVISION_REQUESTED">Revizyon İstendi</option>
            <option value="REJECTED">Reddedildi</option>
          </select>
        </div>

        <div>
          <label
            htmlFor="filter-role"
            className="block text-xs font-semibold text-gray-600 uppercase tracking-wide mb-1"
          >
            Kullanıcı Rolü
          </label>
          <select
            id="filter-role"
            value={userRole}
            disabled={exportType === 'internships' || exportType === 'companies'}
            onChange={(event) => onUserRoleChange(event.target.value)}
            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs text-navy focus:border-navy focus:ring-1 focus:ring-navy disabled:bg-gray-100 disabled:text-gray-400"
          >
            <option value="">Tüm Roller</option>
            <option value="STUDENT">Öğrenci</option>
            <option value="ACADEMIC">Akademik Personel</option>
            <option value="ADMINISTRATIVE">İdari Personel</option>
            <option value="ADMIN">Sistem Yöneticisi</option>
          </select>
        </div>
      </div>

      <div className="flex items-center justify-end gap-3 pt-2">
        <Button
          id="execute-export-btn"
          onClick={onExport}
          disabled={isExporting}
          className="px-6 py-2.5 bg-navy hover:bg-navy-light text-white rounded-xl text-sm font-bold shadow-sm"
        >
          {isExporting ? (
            <>
              <div className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
              Rapor Hazırlanıyor...
            </>
          ) : (
            <>
              <Download className="mr-2 h-4 w-4" />
              Raporu Oluştur ve İndir
            </>
          )}
        </Button>
      </div>
    </div>
  )
}
