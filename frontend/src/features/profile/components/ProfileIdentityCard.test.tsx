import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { ProfileIdentityCard } from './ProfileIdentityCard'

vi.mock('./ProfilePhotoUpload', () => ({
  ProfilePhotoUpload: ({
    currentPhotoPath,
    initials,
    size,
  }: {
    currentPhotoPath: string | null
    initials: string
    size: string
  }) => (
    <div data-testid="profile-photo" data-photo={currentPhotoPath} data-size={size}>
      {initials}
    </div>
  ),
}))

describe('ProfileIdentityCard', () => {
  it('renders the existing identity details and forwards photo presentation props', () => {
    render(
      <ProfileIdentityCard
        firstName="Ada"
        lastName="Yılmaz"
        roleLabel="Akademik Personel"
        departmentName="Yazılım Mühendisliği"
        email="ada@example.test"
        profilePhotoPath="/files/ada.png"
      />,
    )

    expect(screen.getByText('Kurumsal Kimlik')).toBeVisible()
    expect(screen.getByRole('heading', { name: 'Ada Yılmaz' })).toBeVisible()
    expect(screen.getByText('Akademik Personel')).toBeVisible()
    expect(screen.getByText('Yazılım Mühendisliği')).toBeVisible()
    expect(screen.getByText('ada@example.test')).toBeVisible()
    expect(screen.getByTestId('profile-photo')).toHaveAttribute('data-photo', '/files/ada.png')
    expect(screen.getByTestId('profile-photo')).toHaveAttribute('data-size', 'md')
    expect(screen.getByTestId('profile-photo')).toHaveTextContent('AY')
  })
})
