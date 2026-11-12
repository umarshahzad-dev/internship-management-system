import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { AcademicProfileData } from '../api'
import { AcademicIdentityCard } from './AcademicIdentityCard'

vi.mock('../../profile/components/ProfilePhotoUpload', () => ({
  ProfilePhotoUpload: ({ initials, currentPhotoPath, size }: {
    initials?: string
    currentPhotoPath?: string | null
    size?: string
  }) => (
    <div data-testid="profile-photo" data-initials={initials} data-path={currentPhotoPath} data-size={size} />
  ),
}))

const profile: AcademicProfileData = {
  id: 'academic-1',
  email: 'academic@example.test',
  firstName: 'Ada',
  lastName: 'Yılmaz',
  role: 'ACADEMIC',
  departmentId: 'department-1',
  departmentName: 'Bilgisayar Mühendisliği',
  facultyName: 'Mühendislik Fakültesi',
  phone: '',
  address: '',
  tcKimlik: '12345678901',
  profilePhotoPath: 'profiles/ada.png',
}

describe('AcademicIdentityCard', () => {
  it('shows the academic profile fields and preserves identity masking', () => {
    render(<AcademicIdentityCard profile={profile} />)

    expect(screen.getByRole('heading', { name: 'Ada Yılmaz' })).toBeVisible()
    expect(screen.getByText('Mühendislik Fakültesi')).toBeVisible()
    expect(screen.getByText('Bilgisayar Mühendisliği / Akademik')).toBeVisible()
    expect(screen.getByText('academic@example.test')).toBeVisible()
    expect(screen.getByText('123*****01')).toBeVisible()
    expect(screen.getByTestId('profile-photo')).toHaveAttribute('data-initials', 'AY')
    expect(screen.getByTestId('profile-photo')).toHaveAttribute('data-path', 'profiles/ada.png')
    expect(screen.getByTestId('profile-photo')).toHaveAttribute('data-size', 'md')
  })

  it('preserves the university-wide department fallback when no department is assigned', () => {
    render(<AcademicIdentityCard profile={{ ...profile, departmentName: '' }} />)

    expect(screen.getByText('Üniversite Geneli / Akademik')).toBeVisible()
  })
})
