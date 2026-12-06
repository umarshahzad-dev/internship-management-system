export type AdminCrudDomain = 'companies' | 'document-types' | 'calendars' | 'holidays'
export type AdminCrudRow = Record<string, unknown>
export type AdminCrudField = { key: string; label: string; type?: string }

export const adminCrudConfigs: Record<
  AdminCrudDomain,
  { title: string; endpoint: string; listEndpoint?: string; fields: AdminCrudField[] }
> = {
  companies: {
    title: 'Firmalar',
    endpoint: '/companies',
    listEndpoint: '/admin/companies',
    fields: [
      { key: 'name', label: 'Firma adı' },
      { key: 'taxNumber', label: 'Vergi numarası' },
      { key: 'sgkNumber', label: 'SGK numarası (İsteğe bağlı)' },
      { key: 'iban', label: 'IBAN' },
      { key: 'city', label: 'Şehir' },
      { key: 'industry', label: 'Sektör' },
      { key: 'address', label: 'Adres' },
      { key: 'website', label: 'Web sitesi' },
      { key: 'contactPerson', label: 'İrtibat kişisi' },
      { key: 'contactEmail', label: 'İrtibat e-postası' },
      { key: 'contactPhone', label: 'İrtibat telefonu' },
    ],
  },
  'document-types': {
    title: 'Belge türleri',
    endpoint: '/document-types',
    fields: [
      { key: 'name', label: 'Belge adı' },
      { key: 'description', label: 'Açıklama' },
      { key: 'source', label: 'Kaynak' },
      { key: 'allowedFileTypes', label: 'Dosya türleri' },
      { key: 'maxFileSize', label: 'Maksimum boyut', type: 'number' },
      { key: 'isRequired', label: 'Zorunlu', type: 'checkbox' },
    ],
  },
  calendars: {
    title: 'Akademik takvimler',
    endpoint: '/calendars',
    fields: [
      { key: 'termName', label: 'Dönem' },
      { key: 'applicationStart', label: 'Başvuru başlangıcı', type: 'date' },
      { key: 'applicationEnd', label: 'Başvuru bitişi', type: 'date' },
      { key: 'internshipStart', label: 'Staj başlangıcı', type: 'date' },
      { key: 'internshipEnd', label: 'Staj bitişi', type: 'date' },
    ],
  },
  holidays: {
    title: 'Tatiller',
    endpoint: '/holidays',
    fields: [
      { key: 'holidayDate', label: 'Tarih', type: 'date' },
      { key: 'name', label: 'Açıklama' },
    ],
  },
}
