export function toAdminReportFileSlug(value: string): string {
  return value
    .replace(/[ıİğĞüÜşŞöÖçÇ]/g, (character) =>
      ({
        ı: 'i',
        İ: 'I',
        ğ: 'g',
        Ğ: 'G',
        ü: 'u',
        Ü: 'U',
        ş: 's',
        Ş: 'S',
        ö: 'o',
        Ö: 'O',
        ç: 'c',
        Ç: 'C',
      })[character] ?? character,
    )
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}
