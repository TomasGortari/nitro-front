import type { ActionKey } from '../poker/action-keys'

export type UserAnswer
  = | { type: 'FOLD' }
    | { type: 'CALL' }
    | { type: 'CHECK' }
    | { type: 'ALLIN' }
    | { type: 'RAISE', key: `RAISE_${string}` }

export function isCorrectStrict(params: {
  user: UserAnswer
  dominantAction: ActionKey
}): boolean {
  const { user, dominantAction } = params

  if (dominantAction === 'FOLD') return user.type === 'FOLD'
  if (dominantAction === 'CALL') return user.type === 'CALL'
  if (dominantAction === 'CHECK') return user.type === 'CHECK'
  if (dominantAction === 'ALLIN') return user.type === 'ALLIN'

  if (dominantAction.startsWith('RAISE_')) {
    return user.type === 'RAISE' && user.key === dominantAction
  }

  return false
}
