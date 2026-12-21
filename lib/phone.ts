const PHONE_INPUT_RE = /^(?:\+?255\d{9}|0\d{9})$/

/** Normalises a Tanzanian phone number into the canonical +255XXXXXXXXX form. */
export function normalizePhone(input: string): string | null {
  const compact = (input ?? '').replace(/[\s-]/g, '')
  if (!PHONE_INPUT_RE.test(compact)) return null
  const digits = compact.replace(/\D/g, '')
  const national = digits.startsWith('255') ? digits : `255${digits.slice(1)}`
  return `+${national}`
}
