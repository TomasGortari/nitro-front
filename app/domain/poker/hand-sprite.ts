export type Suit = 'C' | 'H' | 'S' | 'D'
export type Rank = 'A' | 'K' | 'Q' | 'J' | 'T' | '9' | '8' | '7' | '6' | '5' | '4' | '3' | '2'

const SUITS: Suit[] = ['C', 'H', 'S', 'D']

// ordre demandé par toi (colonne 1..13)
const RANKS_WINA: Rank[] = ['T', '9', '8', '7', '6', '5', '4', '3', '2', 'A', 'K', 'Q', 'J']

export function rankToWinaIndex(rank: Rank): number {
  const i = RANKS_WINA.indexOf(rank)
  return i >= 0 ? i : 0
}

// hash deterministe (SSR/CSR identical)
export function hashString(s: string): number {
  let h = 5381
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h) ^ s.charCodeAt(i)
  return h >>> 0
}

export function parseHandCode(hand: string): { r1: Rank, r2: Rank, kind: 'pair' | 'suited' | 'offsuit' } | null {
  const m = hand.trim().match(/^([2-9TJQKA])([2-9TJQKA])(s|o)?$/)
  if (!m) return null
  const r1 = m[1] as Rank
  const r2 = m[2] as Rank
  const so = (m[3] ?? '') as 's' | 'o' | ''

  if (r1 === r2) return { r1, r2, kind: 'pair' }
  if (so === 's') return { r1, r2, kind: 'suited' }
  return { r1, r2, kind: 'offsuit' } // default si rien
}

/**
 * Donne 2 suits deterministes à partir de situationId.
 * - suited => même suit
 * - offsuit => suits différents
 * - pair => suits différents
 */
export function pickSuitsForHand(hand: string, situationId: string): [Suit, Suit] {
  const parsed = parseHandCode(hand)
  const h = hashString(`${situationId}:${hand}`)
  const base = SUITS[h % 4]

  if (!parsed) return [base, base]

  if (parsed.kind === 'suited') return [base, base]

  // 2e suit différent
  const h2 = hashString(`${situationId}:${hand}:2`)
  const offset = 1 + (h2 % 3) // 1..3
  const second = SUITS[(SUITS.indexOf(base) + offset) % 4]
  return [base, second]
}
