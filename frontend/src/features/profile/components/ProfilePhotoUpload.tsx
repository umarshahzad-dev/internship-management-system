import React, { useEffect, useRef, useState } from 'react'
import { Camera, Loader2, User } from 'lucide-react'
import { normalizeApiError } from '../../../lib/api'
import { useToast } from '../../../components/ui'
import { useQueryClient } from '@tanstack/react-query'
import { queryKeys } from '../../../lib/query-keys'
import { getCurrentUserPhotoUrl, uploadProfilePhoto } from '../api/user-profile'

export interface ProfilePhotoUploadProps {
  currentPhotoPath?: string | null
  initials?: string
  className?: string
  size?: 'sm' | 'md' | 'lg'
  onUploadSuccess?: (newPath: string) => void
}

export const ProfilePhotoUpload: React.FC<ProfilePhotoUploadProps> = ({
  currentPhotoPath,
  initials,
  className = '',
  size = 'md',
  onUploadSuccess,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [photoVersion, setPhotoVersion] = useState<number>(() => Date.now())
  const { addToast } = useToast()
  const queryClient = useQueryClient()

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl)
    }
  }, [previewUrl])

  const sizeClasses = {
    sm: 'w-16 h-16 text-lg',
    md: 'w-24 h-24 text-2xl',
    lg: 'w-28 h-28 text-3xl',
  }[size]

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    // Max 2MB
    if (file.size > 2 * 1024 * 1024) {
      addToast({
        variant: 'error',
        title: 'Geçersiz Dosya Boyutu',
        message: 'Profil fotoğrafı boyutu en fazla 2MB olabilir.',
      })
      if (fileInputRef.current) fileInputRef.current.value = ''
      return
    }

    // Must be jpg or png
    if (!['image/jpeg', 'image/png'].includes(file.type)) {
      addToast({
        variant: 'error',
        title: 'Geçersiz Dosya Formatı',
        message: 'Yalnızca JPEG veya PNG formatında resim yükleyebilirsiniz.',
      })
      if (fileInputRef.current) fileInputRef.current.value = ''
      return
    }

    const objectUrl = URL.createObjectURL(file)
    setPreviewUrl(objectUrl)

    const formData = new FormData()
    formData.append('file', file)

    setUploading(true)
    try {
      const res = await uploadProfilePhoto(formData)
      addToast({
        variant: 'success',
        title: 'Başarılı',
        message: 'Profil fotoğrafınız başarıyla güncellendi.',
      })
      setPhotoVersion(Date.now())
      await queryClient.invalidateQueries({ queryKey: queryKeys.auth.me })
      await queryClient.invalidateQueries({ queryKey: ['student', 'profile'] })
      await queryClient.invalidateQueries({ queryKey: ['academic', 'profile'] })
      if (onUploadSuccess && res.data?.profilePhotoPath) {
        onUploadSuccess(res.data.profilePhotoPath)
      }
    } catch (err) {
      setPreviewUrl(null)
      const norm = normalizeApiError(err)
      addToast({
        variant: 'error',
        title: 'Yükleme Başarısız',
        message: norm.message || 'Profil fotoğrafı yüklenemedi.',
      })
    } finally {
      setUploading(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  // If we have a local preview or a server-provided photo
  const photoSrc = previewUrl || (currentPhotoPath ? getCurrentUserPhotoUrl(photoVersion) : null)

  return (
    <div className={`relative inline-block ${className}`}>
      <input
        ref={fileInputRef}
        type="file"
        id="profile-photo-input"
        accept="image/jpeg,image/png"
        className="hidden"
        onChange={handleFileChange}
        aria-label="Profil fotoğrafı seç"
      />

      <div
        className={`${sizeClasses} rounded-full overflow-hidden border-2 border-slate-200 bg-slate-100 flex items-center justify-center text-slate-600 font-bold shadow-sm relative group`}
      >
        {photoSrc ? (
          <img src={photoSrc} alt="Profil Fotoğrafı" className="w-full h-full object-cover" />
        ) : initials ? (
          <span>{initials}</span>
        ) : (
          <User className="w-1/2 h-1/2 text-slate-400" />
        )}

        {/* Hover overlay with camera icon */}
        <button
          type="button"
          id="upload-photo-btn"
          disabled={uploading}
          onClick={() => fileInputRef.current?.click()}
          aria-label="Profil fotoğrafı yükle"
          className="absolute inset-0 bg-black/40 text-white flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer disabled:cursor-not-allowed"
        >
          {uploading ? (
            <Loader2 className="w-5 h-5 animate-spin" />
          ) : (
            <>
              <Camera className="w-5 h-5 mb-0.5" />
              <span className="text-[10px] font-medium leading-none">Değiştir</span>
            </>
          )}
        </button>
      </div>

      {/* Floating small button for mobile / clear affordance */}
      <button
        type="button"
        disabled={uploading}
        onClick={() => fileInputRef.current?.click()}
        aria-label="Fotoğraf yükle"
        className="absolute bottom-0 right-0 p-1.5 rounded-full bg-navy text-white hover:bg-[#002b57] shadow transition-colors disabled:opacity-50"
      >
        <Camera className="w-3.5 h-3.5" />
      </button>
    </div>
  )
}
