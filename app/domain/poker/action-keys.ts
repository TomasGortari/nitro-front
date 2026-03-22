export type ActionKey = 'FOLD' | 'CALL' | 'CHECK' | 'ALLIN' | `RAISE_${string}`

export function isRaiseKey(k: string): k is `RAISE_${string}` {
  return k.startsWith('RAISE_')
}

export function raiseToBbFromKey(k: `RAISE_${string}`): number {
  const raw = k.slice('RAISE_'.length)
  const v = Number(raw)
  if (!Number.isFinite(v)) throw new Error(`Invalid raise key: ${k}`)
  return v
}

export function raiseKeyFromBb(bb: number): `RAISE_${string}` {
  // Canonique: 1 décimale max, pas de ".0"
  const s = String(bb)
  const key = s.endsWith('.0') ? s.slice(0, -2) : s
  return `RAISE_${key}`
}
