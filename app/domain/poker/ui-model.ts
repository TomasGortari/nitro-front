import type { ActionKey } from './action-keys'
import { isRaiseKey, raiseToBbFromKey } from './action-keys'
import { computeCallAmountBb } from './spot-math'

export type NitroUiAction
  = | { kind: 'FOLD' }
    | { kind: 'CALL', amountBb: number | null }
    | { kind: 'CHECK' }
    | { kind: 'RAISE', raiseKey: `RAISE_${number}`, toBb: number }
    | { kind: 'ALLIN' }

export function buildNitroUiActions(params: {
  spot: string
  position: 'SB' | 'BB'
  available: ActionKey[]
}): NitroUiAction[] {
  const { spot, position, available } = params
  const callAmount = computeCallAmountBb({ spot, position })

  const out: NitroUiAction[] = []
  for (const k of available) {
    if (k === 'FOLD') out.push({ kind: 'FOLD' })
    else if (k === 'CALL') out.push({ kind: 'CALL', amountBb: callAmount })
    else if (k === 'CHECK') out.push({ kind: 'CHECK' })
    else if (k === 'ALLIN') out.push({ kind: 'ALLIN' })
    else if (isRaiseKey(k)) out.push({ kind: 'RAISE', raiseKey: k, toBb: raiseToBbFromKey(k) })
  }
  return out
}

export function defaultSelectedRaiseKey(available: ActionKey[]): `RAISE_${number}` | null {
  const raises = available.filter(a => a.startsWith('RAISE_')) as `RAISE_${number}`[]
  if (!raises.length) return null
  // Winamax-like: default = plus petit raise disponible (souvent le plus standard)
  const sorted = raises.slice().sort((a, b) => Number(a.slice(6)) - Number(b.slice(6)))
  return sorted[0] ?? null
}
