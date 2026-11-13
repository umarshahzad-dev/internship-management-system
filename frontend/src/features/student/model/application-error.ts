interface ApplicationErrorShape {
  message?: string
  response?: {
    data?: {
      error?: { message?: unknown }
      message?: unknown
    }
  }
}

export function extractApplicationErrorMessage(
  error: unknown,
  fallback: string,
): string {
  if (!error) return fallback

  const details = error as ApplicationErrorShape
  const raw =
    details.response?.data?.error?.message ??
    details.response?.data?.message ??
    details.message

  if (Array.isArray(raw)) {
    return raw.map((message) => String(message)).join('\n')
  }
  if (typeof raw === 'string' && raw.trim()) {
    return raw
  }
  return fallback
}
