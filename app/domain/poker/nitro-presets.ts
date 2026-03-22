import type { ActionKey } from './action-keys'
import { isRaiseKey, raiseToBbFromKey } from './action-keys'

export function detectStepBb(available: ActionKey[]): number {
  // Si on voit une décimale .5 ou .1, on adapte
  const raises = available.filter(isRaiseKey).map(raiseToBbFromKey)
  if (!raises.length) return 0.5

  const hasTenth = raises.some(x => Math.abs(x * 10 - Math.round(x * 10)) < 1e-9 && Math.abs(x * 2 - Math.round(x * 2)) > 1e-9)
  if (hasTenth) return 0.1

  const hasHalf = raises.some(x => Math.abs(x * 2 - Math.round(x * 2)) < 1e-9)
  if (hasHalf) return 0.5

  return 1
}

function parseSbOpenTo(spot: string): number | null {
  const m = spot.match(/^SB_Open_R(\d+(?:\.\d+)?)$/)
  if (!m) return null
  const v = Number(m[1])
  return Number.isFinite(v) ? v : null
}

export function computePotTotalBb(spot: string): number | null {
  const openTo = parseSbOpenTo(spot)
  if (openTo != null) return openTo + 1 // SB total openTo + BB 1
  if (spot === 'SB_Open_Call') return 2
  if (spot === 'SB_Open') return 1.5 // limp/complete -> 1 + 1
  return null
}

export function computeBaseBetBb(spot: string): number | null {
  const openTo = parseSbOpenTo(spot)
  if (openTo != null) return openTo
  if (spot === 'SB_Open_Call') return 1
  return null
}

export function snapBb(bb: number, step: number): number {
  return Math.round(bb / step) * step
}

export function computeNitroPresetsBb(params: {
  spot: string
  step: number
}): { potTo: number | null, x3: number | null, x2_5: number | null } {
  const potTotal = computePotTotalBb(params.spot)
  const baseBet = computeBaseBetBb(params.spot)
  if (potTotal == null || baseBet == null) {
    return { potTo: null, x3: null, x2_5: null }
  }

  const potTo = snapBb(potTotal + baseBet, params.step)
  const x3 = snapBb(baseBet * 3, params.step)
  const x2_5 = snapBb(baseBet * 2.5, params.step)

  return { potTo, x3, x2_5 }
}
