import { toDateOnly } from '../../application/mappers/date-only.mapper'

export function safeDate(val: Date | string | null | undefined): string {
  return toDateOnly(val)
}
