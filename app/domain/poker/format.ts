export function formatBbFr(bb: number): string {
  const s = String(bb)
  return s.replace('.', ',')
}
