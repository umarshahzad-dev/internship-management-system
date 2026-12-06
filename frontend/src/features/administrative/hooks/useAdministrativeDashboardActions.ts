import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import type { SgkItemContext } from '../components/SgkProcessingModal'

export interface AdministrativeDashboardRow extends SgkItemContext {
  documentPath?: string | null
  internshipStatus?: string
}

export function useAdministrativeDashboardActions() {
  const queryClient = useQueryClient()
  const [selectedRow, setSelectedRow] = useState<AdministrativeDashboardRow | null>(null)
  const [modalOpen, setModalOpen] = useState(false)

  const openModal = (row: AdministrativeDashboardRow) => {
    setSelectedRow(row)
    setModalOpen(true)
  }

  const closeModal = () => setModalOpen(false)

  const refreshRows = async () => {
    await queryClient.invalidateQueries({ queryKey: ['sgk'] })
    await queryClient.invalidateQueries({ queryKey: ['internships'] })
  }

  return { selectedRow, modalOpen, openModal, closeModal, refreshRows }
}
