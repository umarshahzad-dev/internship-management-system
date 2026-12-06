export function matchesInternshipEndingWindow(
  internshipStatus: string,
  endDate: string | undefined,
  endingWithin: number,
  currentDate = new Date(),
): boolean {
  if (!endingWithin) return true
  if (internshipStatus !== 'ONGOING' || !endDate) return false

  const today = new Date(currentDate)
  today.setHours(0, 0, 0, 0)

  const deadline = new Date(today)
  deadline.setDate(deadline.getDate() + endingWithin)

  const end = new Date(endDate)
  end.setHours(0, 0, 0, 0)

  return end >= today && end <= deadline
}
