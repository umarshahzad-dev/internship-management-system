interface SearchableAnnouncement {
  title: string
  content: string
}

export function matchesAnnouncementSearch(
  announcement: SearchableAnnouncement,
  search: string,
): boolean {
  const searchableText = `${announcement.title} ${announcement.content}`
    .toLocaleLowerCase('tr-TR')

  return searchableText.includes(search.toLocaleLowerCase('tr-TR'))
}
