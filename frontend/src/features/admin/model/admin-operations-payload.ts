type FormValues = Record<string, unknown>

export function buildAdminUserCreatePayload(
  form: FormValues,
  role: string,
): FormValues {
  return {
    ...form,
    departmentId: role === 'ADMIN' ? null : form.departmentId || undefined,
    studentNumber: role === 'STUDENT' ? form.studentNumber || undefined : undefined,
    tcKimlik: form.tcKimlik ? String(form.tcKimlik).trim() : undefined,
  }
}

export function buildAdminUserUpdatePayload(form: FormValues): FormValues {
  return {
    firstName: String(form.firstName ?? '').trim() || undefined,
    lastName: String(form.lastName ?? '').trim() || undefined,
    role: form.role,
    isActive: form.isActive !== false,
    studentNumber: String(form.studentNumber ?? '').trim() || null,
    departmentId: form.departmentId ? String(form.departmentId) : null,
    ...(form.tcKimlik !== undefined
      ? { tcKimlik: String(form.tcKimlik).trim() || null }
      : {}),
  }
}

export function buildAdminDepartmentPayload(form: FormValues): FormValues {
  return {
    name: String(form.name ?? '').trim(),
    facultyName: String(form.facultyName ?? '').trim(),
    minInternshipDays: Number(form.minInternshipDays) || 20,
    maxInternshipDays: Number(form.maxInternshipDays) || 60,
  }
}
