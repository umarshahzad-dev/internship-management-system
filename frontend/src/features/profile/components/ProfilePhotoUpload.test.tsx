import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { api } from '../../../lib/api'
import { ToastContext } from '../../../components/ui/toast-context'
import { ProfilePhotoUpload } from './ProfilePhotoUpload'

function renderUploader(onUploadSuccess?: (newPath: string) => void) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const invalidateQueries = vi.spyOn(queryClient, 'invalidateQueries')
  const addToast = vi.fn(() => 1)

  const { unmount } = render(
    <QueryClientProvider client={queryClient}>
      <ToastContext.Provider value={{ addToast, dismissToast: vi.fn() }}>
        <ProfilePhotoUpload
          currentPhotoPath="/files/current.png"
          initials="AB"
          onUploadSuccess={onUploadSuccess}
        />
      </ToastContext.Provider>
    </QueryClientProvider>,
  )

  return { addToast, invalidateQueries, unmount }
}

describe('ProfilePhotoUpload', () => {
  afterEach(() => vi.restoreAllMocks())

  it('rejects files above 2 MB without making an API request', () => {
    const post = vi.spyOn(api, 'post')
    const { addToast } = renderUploader()
    const file = new File([new Uint8Array(2 * 1024 * 1024 + 1)], 'large.jpg', {
      type: 'image/jpeg',
    })

    fireEvent.change(screen.getByLabelText('Profil fotoğrafı seç'), {
      target: { files: [file] },
    })

    expect(post).not.toHaveBeenCalled()
    expect(addToast).toHaveBeenCalledWith(
      expect.objectContaining({ variant: 'error', title: 'Geçersiz Dosya Boyutu' }),
    )
  })

  it('rejects formats other than JPEG and PNG without making an API request', () => {
    const post = vi.spyOn(api, 'post')
    const { addToast } = renderUploader()
    const file = new File(['avatar'], 'avatar.gif', { type: 'image/gif' })

    fireEvent.change(screen.getByLabelText('Profil fotoğrafı seç'), {
      target: { files: [file] },
    })

    expect(post).not.toHaveBeenCalled()
    expect(addToast).toHaveBeenCalledWith(
      expect.objectContaining({ variant: 'error', title: 'Geçersiz Dosya Formatı' }),
    )
  })

  it('uploads a valid photo, invalidates the aligned profile queries, revokes object URL, and reports its path (F13-011)', async () => {
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:profile-preview')
    const revokeObjectURL = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {})
    const post = vi.spyOn(api, 'post').mockResolvedValue({
      data: { profilePhotoPath: '/files/new-photo.png' },
    } as never)
    const onUploadSuccess = vi.fn()
    const { addToast, invalidateQueries, unmount } = renderUploader(onUploadSuccess)

    fireEvent.change(screen.getByLabelText('Profil fotoğrafı seç'), {
      target: { files: [new File(['avatar'], 'avatar.png', { type: 'image/png' })] },
    })

    await waitFor(() => expect(onUploadSuccess).toHaveBeenCalledWith('/files/new-photo.png'))
    expect(post).toHaveBeenCalledWith(
      '/users/me/photo',
      expect.any(FormData),
      { headers: { 'Content-Type': 'multipart/form-data' } },
    )
    expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: ['auth', 'me'] })
    expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: ['student', 'profile'] })
    expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: ['academic', 'profile'] })
    expect(addToast).toHaveBeenCalledWith(
      expect.objectContaining({ variant: 'success', title: 'Başarılı' }),
    )

    unmount()
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:profile-preview')
  })
})
