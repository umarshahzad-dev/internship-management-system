import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { AcademicEvaluationActionBar } from './AcademicEvaluationActionBar'

describe('AcademicEvaluationActionBar', () => {
  it('sends the selected final result and keeps revision available', () => {
    const onFinalize = vi.fn()
    const onRequestRevision = vi.fn()

    render(
      <AcademicEvaluationActionBar
        canFinalize
        onFinalize={onFinalize}
        onRequestRevision={onRequestRevision}
      />,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Düzeltme İste' }))
    fireEvent.click(screen.getByRole('button', { name: 'Kaldı (Başarısız)' }))
    fireEvent.click(screen.getByRole('button', { name: 'Geçti (Başarılı)' }))

    expect(onRequestRevision).toHaveBeenCalledOnce()
    expect(onFinalize.mock.calls).toEqual([['FAIL'], ['PASS']])
  })
})
