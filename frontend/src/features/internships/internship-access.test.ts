import { describe, expect, it } from 'vitest'
import { getDailyLogEditPolicy } from './internship-access'

describe('daily log edit policy', () => {
  it('allows students to edit logs before the evaluation statuses', () => {
    expect(getDailyLogEditPolicy('STUDENT', 'ONGOING')).toEqual({
      canEdit: true,
      description: 'Staj günlerinizi düzenli olarak kaydedin.',
    })
  })

  it.each(['EVALUATION', 'GRADED', 'COMPLETED'])(
    'keeps student logs read-only for %s',
    (status) => {
      expect(getDailyLogEditPolicy('STUDENT', status)).toEqual({
        canEdit: false,
        description: 'Staj tamamlandığı için günlük kayıtlar salt okunurdur.',
      })
    },
  )

  it('keeps other roles read-only and preserves status-specific descriptions', () => {
    expect(getDailyLogEditPolicy('ACADEMIC', 'EVALUATION')).toEqual({
      canEdit: false,
      description: 'Staj tamamlandığı için günlük kayıtlar salt okunurdur.',
    })
    expect(getDailyLogEditPolicy('ADMINISTRATIVE', 'ONGOING')).toEqual({
      canEdit: false,
      description: 'Bu rolde günlük kayıtlar salt okunurdur.',
    })
  })
})
