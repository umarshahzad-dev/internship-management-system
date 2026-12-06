import {
  BriefcaseBusiness,
  Building2,
  CheckCircle2,
  Clock3,
  FolderOpen,
  ShieldAlert,
  Users,
  XCircle,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { Badge } from '../../../components/ui'
import type { AdminDashboardSummary } from '../api'

const cards = [
  [
    'totalApplications',
    'TOPLAM BAŞVURU',
    'Kapsamdaki toplam staj başvurusu',
    FolderOpen,
    '/admin/internships?term=current',
  ],
  [
    'pendingSgk',
    'SGK BEKLEYEN',
    'SGK işlemi bekleyen başvurular',
    ShieldAlert,
    '/admin/internships?term=current&status=APPROVED_PENDING_SGK',
  ],
  [
    'activeInternships',
    'AKTİF STAJLAR',
    'Devam eden staj kayıtları',
    BriefcaseBusiness,
    '/admin/internships?term=current&status=ONGOING,ACTIVE',
  ],
  [
    'completed',
    'TAMAMLANAN',
    'Notlandırılmış stajlar',
    CheckCircle2,
    '/admin/internships?term=current&status=GRADED',
  ],
  [
    'activeCompanies',
    'AKTİF FİRMA SAYISI',
    'Bu dönemde staj yürütülen firmalar',
    Building2,
    '/admin/companies?termActive=true',
  ],
  [
    'pendingActions',
    'İŞLEM BEKLEYEN',
    'Komisyon veya firma adımı bekleyen',
    Clock3,
    '/admin/internships?term=current&status=PENDING_EMPLOYER,PENDING_COMMISSION',
  ],
  [
    'rejectedOrRevision',
    'REDDEDİLEN BAŞVURU',
    'Reddedilen veya revizyon bekleyen',
    XCircle,
    '/admin/internships?term=current&status=REJECTED,REVISION',
  ],
  [
    'activeUsers',
    'SİSTEM KULLANICI SAYISI',
    'Aktif sistem kullanıcısı',
    Users,
    '/admin/users',
  ],
] as const

interface AdminDashboardKpiCardsProps {
  kpis: AdminDashboardSummary['kpis']
}

export function AdminDashboardKpiCards({ kpis }: AdminDashboardKpiCardsProps) {
  return (
    <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map(([key, title, subtitle, Icon, href]) => {
        const showsUrgentSgkBadge = key === 'pendingSgk' && kpis[key] > 0

        return (
          <Link
            key={key}
            to={href}
            className={`group relative rounded-md border bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-navy ${showsUrgentSgkBadge ? 'border-red border-l-4' : 'border-gray-200'}`}
          >
            <Icon
              className="absolute right-4 top-4 h-5 w-5 text-navy/50 group-hover:text-red"
              aria-hidden="true"
            />
            <p className="text-[11px] font-bold tracking-[0.14em] text-gray-500">
              {title}
            </p>
            <p className="mt-3 text-3xl font-bold tabular-nums text-navy">
              {kpis[key]}
            </p>
            <p className="mt-1 text-xs text-gray-500">
              {showsUrgentSgkBadge ? (
                <Badge variant="danger">ACİL</Badge>
              ) : (
                subtitle
              )}
            </p>
          </Link>
        )
      })}
    </div>
  )
}
