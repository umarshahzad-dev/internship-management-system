import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Badge, DataToolbar, EmptyState, ErrorState, LoadingState, PageHeader, Panel, Pagination, Table } from '../../../components/ui'
import { api, unwrapPaginated } from '../../../lib/api'
import { DocumentTitle } from '../../../routes/pages'

interface AnnouncementItem {
  id: string
  title: string
  content: string
  departmentId: string | null
  createdAt: string
  isActive?: boolean
}

export function AdministrativeAnnouncementsPage() {
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const pageSize = 15

  const query = useQuery({
    queryKey: ['announcements', 'administrative'],
    queryFn: async () => {
      const response = await api.get<any>('/announcements')
      const raw = unwrapPaginated(response.data)
      return raw.map((item: any) => ({
        id: item.id || item._id,
        title: item.title || item._title || '',
        content: item.content || item._content || '',
        departmentId: item.departmentId !== undefined ? item.departmentId : (item._departmentId ?? null),
        createdAt: item.createdAt || item._createdAt || '',
        isActive: item.isActive ?? item._isActive ?? true,
      })) as AnnouncementItem[]
    },
  })

  const allItems = query.data ?? []

  const filteredItems = allItems.filter((item) => {
    const q = search.trim().toLocaleLowerCase('tr-TR')
    if (!q) return true
    return (
      item.title.toLocaleLowerCase('tr-TR').includes(q) ||
      item.content.toLocaleLowerCase('tr-TR').includes(q)
    )
  })

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / pageSize))
  const paginatedItems = filteredItems.slice((page - 1) * pageSize, page * pageSize)

  const columns = [
    {
      key: 'title',
      header: 'BAŞLIK',
      render: (item: AnnouncementItem) => (
        <div>
          <p className="font-semibold text-navy">{item.title}</p>
          <p className="mt-0.5 line-clamp-1 text-xs text-gray-500">{item.content}</p>
        </div>
      ),
    },
    {
      key: 'scope',
      header: 'KAPSAM',
      render: (item: AnnouncementItem) => (
        <Badge variant={item.departmentId ? 'warning' : 'info'}>
          {item.departmentId ? 'Bölüm Duyurusu' : 'Tüm Üniversite'}
        </Badge>
      ),
    },
    {
      key: 'createdAt',
      header: 'YAYIN TARİHİ',
      render: (item: AnnouncementItem) => (
        <span className="tabular-nums text-xs text-gray-600">
          {item.createdAt ? new Date(item.createdAt).toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '—'}
        </span>
      ),
    },
  ]

  return (
    <>
      <DocumentTitle title="Duyurular" />
      <PageHeader
        title="Duyurular"
        description="Üniversite geneli ve bölümünüze özel güncel kurumsal duyurular."
        backHref="/admin-staff/dashboard"
        backLabel="Çalışma alanına dön"
      />

      <Panel>
        <DataToolbar
          search={{
            value: search,
            onChange: (val) => {
              setSearch(val)
              setPage(1)
            },
            placeholder: 'Duyuru başlığı veya içeriği ara…',
          }}
        />

        {query.isLoading ? (
          <LoadingState label="Duyurular yükleniyor" />
        ) : query.isError ? (
          <ErrorState
            title="Duyurular alınamadı"
            message="Kayıtlar yüklenirken bir sorun oluştu."
            onRetry={() => void query.refetch()}
          />
        ) : filteredItems.length === 0 ? (
          <EmptyState
            title="Duyuru bulunamadı"
            message={search ? 'Arama ölçütlerinize uygun duyuru bulunamadı.' : 'Henüz yayınlanmış bir duyuru bulunmuyor.'}
          />
        ) : (
          <>
            <div className="mt-4 overflow-x-auto">
              <Table
                caption="Kurumsal duyurular"
                columns={columns}
                data={paginatedItems}
                rowKey={(item) => item.id}
              />
            </div>
            <Pagination
              className="mt-4 justify-end"
              page={page}
              totalPages={totalPages}
              onPageChange={setPage}
            />
          </>
        )}
      </Panel>
    </>
  )
}
