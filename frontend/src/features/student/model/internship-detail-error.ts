type InternshipDetailError = {
  response?: {
    data?: {
      error?: { message?: string }
      message?: string
    }
  }
  message?: string
}

export function getInternshipDetailErrorMessage(error: InternshipDetailError | null | undefined): string | undefined {
  return error?.response?.data?.error?.message ||
    error?.response?.data?.message ||
    error?.message
}
