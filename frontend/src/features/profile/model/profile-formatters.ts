export function formatUnitDepartment(role?: string, departmentName?: string | null): string {
  if (role === 'ADMIN') {
    return 'Üniversite Geneli / Admin'
  }
  if (role === 'ADMINISTRATIVE') {
    return departmentName
      ? `${departmentName} / Bölüm İdari İşler`
      : 'Üniversite Geneli / Bölüm İdari İşler'
  }
  if (role === 'ACADEMIC') {
    return departmentName
      ? `${departmentName} / Akademik`
      : 'Üniversite Geneli / Akademik'
  }
  if (role === 'STUDENT') {
    return departmentName
      ? `${departmentName} / Öğrenci`
      : 'Üniversite Geneli / Öğrenci'
  }
  return departmentName || 'Üniversite Geneli'
}
