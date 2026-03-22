type Pos = 'SB' | 'BB'

function parseSbOpenTo(spot: string): number | null {
  // "SB_Open_R2" => 2 ; "SB_Open_R2.5" => 2.5
  const m = spot.match(/^SB_Open_R(\d+(?:\.\d+)?)$/)
  if (!m) return null
  const v = Number(m[1])
  return Number.isFinite(v) ? v : null
}

export function computeCallAmountBb(params: { spot: string, position: Pos }): number | null {
  const { spot, position } = params

  // V1 minimal (ton exemple)
  const sbOpenTo = parseSbOpenTo(spot)
  if (sbOpenTo != null) {
    if (position === 'BB') {
      // BB a déjà 1bb posté
      const toCall = sbOpenTo - 1
      return toCall >= 0 ? Number(toCall.toFixed(1)) : null
    }
    if (position === 'SB') {
      // SB open lui-même : pas de CALL attendu en général
      return null
    }
  }

  // TODO: ajoute ici d'autres patterns si tu en as (limp, BB open, 3bet spots, etc.)
  return null
}
