export function fmtInt(value: number): string {
  return value.toLocaleString('en-IN')
}

export function fmt(value: number, digits = 2): string {
  return value.toFixed(digits)
}

export function fmtOrDash(value: number | null, digits = 2): string {
  return value === null ? '—' : value.toFixed(digits)
}