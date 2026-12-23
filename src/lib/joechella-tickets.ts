export const JOECHELLA_SLUG = 'joechella-big-one-december-11-2026'
export const MAX_JOECHELLA_TICKETS = 10

/** Only Joechella supports a named group booking; other events stay single-seat. */
export function validateTicketNames(slug: string, value: unknown): string[] | undefined {
  if (value === undefined) return undefined
  if (slug !== JOECHELLA_SLUG || !Array.isArray(value) || value.length < 1 || value.length > MAX_JOECHELLA_TICKETS) {
    throw new Error('Choose between 1 and 10 tickets for Joechella.')
  }
  const names = value.map(name => typeof name === 'string' ? name.trim() : '')
  if (names.some(name => !name || name.length > 100 || /[\r\n\x00-\x1f]/.test(name))) {
    throw new Error('Enter a full name (up to 100 characters) for every ticket.')
  }
  return names
}

export function ticketNamesFromMetadata(slug: string, metadata: Record<string, string> | null | undefined): string[] | undefined {
  if (!metadata?.ticket_quantity) return undefined
  const count = Number(metadata.ticket_quantity)
  if (!Number.isInteger(count) || count < 1 || count > MAX_JOECHELLA_TICKETS) throw new Error('Invalid ticket quantity.')
  return validateTicketNames(slug, Array.from({ length: count }, (_, i) => metadata[`ticket_name_${i + 1}`]))
}

export function buildTicketMetadata(slug: string, names?: string[]): Record<string, string> {
  const checked = validateTicketNames(slug, names)
  if (!checked) return {}
  return Object.fromEntries([['ticket_quantity', String(checked.length)], ...checked.map((name, i) => [`ticket_name_${i + 1}`, name])])
}
