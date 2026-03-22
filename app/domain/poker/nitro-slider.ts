import type { ActionKey } from './action-keys'
import { isRaiseKey, raiseToBbFromKey, raiseKeyFromBb } from './action-keys'
import { detectStepBb, snapBb } from './nitro-presets'

export function minRaiseBb(available: ActionKey[]): number | null {
  const raises = available.filter(isRaiseKey).map(raiseToBbFromKey)
  if (!raises.length) return null
  return Math.min(...raises)
}

export function maxRaiseBb(params: { stackDepth: number, hasAllIn: boolean }): number {
  // simple: max = stackDepth (tapis en BB). Suffisant pour ton usage perso.
  // (si tu veux être poker-rule exact plus tard, on raffine)
  return params.hasAllIn ? params.stackDepth : params.stackDepth
}

export function buildSliderValues(params: {
  available: ActionKey[]
  stackDepth: number
  hasAllIn: boolean
}): { step: number, values: number[] } {
  const step = detectStepBb(params.available)

  const minR = minRaiseBb(params.available)
  if (minR == null) return { step, values: [] }

  const maxR = maxRaiseBb({ stackDepth: params.stackDepth, hasAllIn: params.hasAllIn })

  const a = snapBb(minR, step)
  const b = snapBb(maxR, step)

  const out: number[] = []
  for (let x = a; x <= b + 1e-9; x = Number((x + step).toFixed(4))) {
    out.push(Number(x.toFixed(1)))
  }
  return { step, values: out }
}

export function toRaiseKeyIfPossible(bb: number): `RAISE_${string}` {
  return raiseKeyFromBb(bb)
}
