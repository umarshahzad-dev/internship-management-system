import { describe, expect, it } from 'vitest'
import { matchesAnnouncementSearch } from './announcement-search'

describe('matchesAnnouncementSearch', () => {
  const announcement = {
    title: 'İşletme Staj Başvurusu',
    content: 'Dönem takvimi ve teslim tarihleri',
  }

  it('matches title and content with Turkish locale casing', () => {
    expect(matchesAnnouncementSearch(announcement, 'işletme')).toBe(true)
    expect(matchesAnnouncementSearch(announcement, 'TESLİM TARİHLERİ')).toBe(true)
  })

  it('returns false when the search text is absent', () => {
    expect(matchesAnnouncementSearch(announcement, 'mühendislik')).toBe(false)
  })
})
