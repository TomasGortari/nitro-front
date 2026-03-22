import type { Situations } from '../../types/directus'
import type { ActionKey } from '../poker/action-keys'
import type { UserAnswer } from './validate-nitro'
import { raiseKeyFromBb, raiseToBbFromKey } from '../poker/action-keys'

function canonicalActionKey(action: string | null | undefined): ActionKey | '' {
  if (!action) return ''
  if (action.startsWith('RAISE_')) {
    try {
      return raiseKeyFromBb(raiseToBbFromKey(action as `RAISE_${string}`))
    } catch {
      return action as ActionKey
    }
  }
  return action as ActionKey
}

function userAnswerToActionKey(user: UserAnswer): ActionKey {
  if (user.type === 'RAISE') {
    return canonicalActionKey(user.key) as ActionKey
  }
  return user.type
}

function getBestFreqAction(s: Situations): ActionKey | '' {
  const strat = (s.solver_strategy ?? {}) as Record<string, number>
  const entries = Object.entries(strat)
    .map(([k, v]) => [canonicalActionKey(k), Number(v) || 0] as const)
    .sort((a, b) => b[1] - a[1])

  return entries[0]?.[0] ?? ''
}

function getBestEv(s: Situations): number | null {
  const evs = (s.solver_evs ?? {}) as Record<string, number>
  const vals = Object.values(evs).map(x => Number(x)).filter(Number.isFinite)
  if (!vals.length) return null
  return Math.max(...vals)
}

function getEvForAction(s: Situations, action: ActionKey): number | null {
  const evs = (s.solver_evs ?? {}) as Record<string, number>
  const v = Number(evs[action])
  return Number.isFinite(v) ? v : null
}

function getFreqForAction(s: Situations, action: ActionKey): number | null {
  const strat = (s.solver_strategy ?? {}) as Record<string, number>
  const v = Number(strat[action])
  return Number.isFinite(v) ? v : null
}

export type EvaluationResult = {
  chosenAction: ActionKey
  expectedAction: ActionKey | ''
  isCorrect: boolean
  chosenEv: number | null
  bestEv: number | null
  evLoss: number | null
  chosenFreq: number | null
  expectedFreq: number | null
}

export function evaluateSituationAnswer(
  situation: Situations,
  user: UserAnswer
): EvaluationResult {
  const chosenAction = userAnswerToActionKey(user)

  const expectedAction
    = canonicalActionKey(situation.dominant_action) || getBestFreqAction(situation)

  const chosenEv = getEvForAction(situation, chosenAction)
  const bestEv = getBestEv(situation)
  const evLoss
    = chosenEv != null && bestEv != null
      ? Math.round((bestEv - chosenEv) * 1e6) / 1e6
      : null

  const chosenFreq = getFreqForAction(situation, chosenAction)
  const expectedFreq = expectedAction ? getFreqForAction(situation, expectedAction) : null

  return {
    chosenAction,
    expectedAction,
    isCorrect: chosenAction === expectedAction,
    chosenEv,
    bestEv,
    evLoss,
    chosenFreq,
    expectedFreq
  }
}
