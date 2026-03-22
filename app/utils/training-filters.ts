export const ALL_LABEL = 'Tous'
export const NONE_LABEL = 'Aucun'

export type Mode = 'all' | 'none' | 'some'
export type SelectionState = string[]

export type Group = {
  title: string
  values: string[]
}

export type TrainingFilterState = {
  spot: SelectionState
  stack: SelectionState
  pairs: SelectionState
  suited: SelectionState
  offsuit: SelectionState
  mixed: SelectionState
  dominantAction: SelectionState
  limit: number
  sort: string
}

export const SPOT_VALUES = ['SB_Open', 'SB_Open_Call', 'SB_Open_R2', 'SB_Open_RAI'] as const
export const STACK_VALUES = ['15', '13', '11', '9', '7', '5'] as const
export const PAIR_VALUES = ['AA', 'KK', 'QQ', 'JJ', 'TT', '99', '88', '77', '66', '55', '44', '33', '22'] as const
export const MIXED_VALUES = ['Mixed', 'Pure'] as const
export const DOMINANT_ACTION_VALUES = [
  'FOLD',
  'CHECK',
  'CALL',
  'RAISE_2',
  'RAISE_2.5',
  'RAISE_3',
  'RAISE_3.5',
  'RAISE_4',
  'RAISE_4.5',
  'RAISE_5'
] as const

const RANKS = ['A', 'K', 'Q', 'J', 'T', '9', '8', '7', '6', '5', '4', '3', '2'] as const

function toCsv(values: string[]) {
  return values.join(',')
}

function parseCsv(raw?: string) {
  if (!raw) return []
  return raw.split(',').map(v => v.trim()).filter(Boolean)
}

export function createDefaultSelection(): SelectionState {
  return [ALL_LABEL]
}

export function normalizeSelection(selection: SelectionState, allowedValues: readonly string[]): SelectionState {
  const cleaned = Array.from(new Set(selection)).filter(v => [ALL_LABEL, NONE_LABEL, ...allowedValues].includes(v))
  if (!cleaned.length) return [ALL_LABEL]
  if (cleaned.includes(ALL_LABEL)) return [ALL_LABEL]
  if (cleaned.includes(NONE_LABEL)) return [NONE_LABEL]
  return cleaned
}

function resolveSelectionSet(selection: SelectionState, allowedValues: readonly string[]) {
  const normalized = normalizeSelection(selection, allowedValues)
  if (normalized.includes(ALL_LABEL)) return new Set(allowedValues)
  if (normalized.includes(NONE_LABEL)) return new Set<string>()
  return new Set(normalized)
}

function selectionFromSet(selectedSet: Set<string>, allowedValues: readonly string[]): SelectionState {
  const ordered = allowedValues.filter(v => selectedSet.has(v))
  if (!ordered.length) return [NONE_LABEL]
  if (ordered.length === allowedValues.length) return [ALL_LABEL]
  return ordered
}

export function toggleSelection(
  currentSelection: SelectionState,
  value: string,
  allowedValues: readonly string[]
): SelectionState {
  if (value === ALL_LABEL) return [ALL_LABEL]
  if (value === NONE_LABEL) return [NONE_LABEL]
  if (!allowedValues.includes(value)) return normalizeSelection(currentSelection, allowedValues)

  const selectedSet = resolveSelectionSet(currentSelection, allowedValues)
  if (selectedSet.has(value)) selectedSet.delete(value)
  else selectedSet.add(value)
  return selectionFromSet(selectedSet, allowedValues)
}

function modeFromSelection(selection: SelectionState, allowedValues: readonly string[]): Mode {
  const normalized = normalizeSelection(selection, allowedValues)
  if (normalized.includes(ALL_LABEL)) return 'all'
  if (normalized.includes(NONE_LABEL)) return 'none'
  return normalized.length ? 'some' : 'none'
}

function valuesFromSelection(selection: SelectionState, allowedValues: readonly string[]) {
  const mode = modeFromSelection(selection, allowedValues)
  if (mode !== 'some') return []
  return normalizeSelection(selection, allowedValues).filter(v => v !== ALL_LABEL && v !== NONE_LABEL)
}

export function buildCompactFilterQuery(state: TrainingFilterState): Record<string, string> {
  const q: Record<string, string> = {
    limit: String(Math.max(1, Math.min(500, Number(state.limit) || 80))),
    sort: state.sort || '-exploitability_cost'
  }

  const spotMode = modeFromSelection(state.spot, SPOT_VALUES)
  const stackMode = modeFromSelection(state.stack, STACK_VALUES)
  const pairsMode = modeFromSelection(state.pairs, PAIR_VALUES)
  const suitedMode = modeFromSelection(state.suited, SUITED_VALUES)
  const offsuitMode = modeFromSelection(state.offsuit, OFFSUIT_VALUES)
  const mixedMode = modeFromSelection(state.mixed, MIXED_VALUES)
  const dominantMode = modeFromSelection(state.dominantAction, DOMINANT_ACTION_VALUES)

  q.spot_mode = spotMode
  q.stack_mode = stackMode
  q.pairs_mode = pairsMode
  q.suited_mode = suitedMode
  q.offsuit_mode = offsuitMode
  q.mixed_mode = mixedMode
  q.dominant_mode = dominantMode

  const spotValues = valuesFromSelection(state.spot, SPOT_VALUES)
  const stackValues = valuesFromSelection(state.stack, STACK_VALUES)
  const pairsValues = valuesFromSelection(state.pairs, PAIR_VALUES)
  const suitedValues = valuesFromSelection(state.suited, SUITED_VALUES)
  const offsuitValues = valuesFromSelection(state.offsuit, OFFSUIT_VALUES)
  const mixedValues = valuesFromSelection(state.mixed, MIXED_VALUES)
  const dominantValues = valuesFromSelection(state.dominantAction, DOMINANT_ACTION_VALUES)

  if (spotValues.length) q.spot = toCsv(spotValues)
  if (stackValues.length) q.stack_depth = toCsv(stackValues)
  if (pairsValues.length) q.pairs = toCsv(pairsValues)
  if (suitedValues.length) q.suited = toCsv(suitedValues)
  if (offsuitValues.length) q.offsuit = toCsv(offsuitValues)
  if (dominantValues.length) q.dominant_action = toCsv(dominantValues)

  if (mixedMode === 'some') {
    const hasMixed = mixedValues.includes('Mixed')
    const hasPure = mixedValues.includes('Pure')
    if (hasMixed && !hasPure) q.is_mixed = '1'
    if (hasPure && !hasMixed) q.is_mixed = '0'
  }

  return q
}

export function isAnyCategoryNone(compactQuery: Record<string, string>) {
  if (compactQuery.spot_mode === 'none') return true
  if (compactQuery.stack_mode === 'none') return true
  if (compactQuery.mixed_mode === 'none') return true
  if (compactQuery.dominant_mode === 'none') return true
  return [compactQuery.pairs_mode, compactQuery.suited_mode, compactQuery.offsuit_mode].every(mode => mode === 'none')
}

export function buildApiQueryFromCompact(compactQuery: Record<string, string>): Record<string, string> {
  const q: Record<string, string> = {
    limit: compactQuery.limit || '80',
    sort: compactQuery.sort || '-exploitability_cost'
  }

  if (compactQuery.spot_mode === 'some' && compactQuery.spot) q.spot = compactQuery.spot
  if (compactQuery.stack_mode === 'some' && compactQuery.stack_depth) q.stack_depth = compactQuery.stack_depth
  if (compactQuery.dominant_mode === 'some' && compactQuery.dominant_action) q.dominant_action = compactQuery.dominant_action

  if (compactQuery.mixed_mode === 'some') {
    if (compactQuery.is_mixed === '1' || compactQuery.is_mixed === '0') q.is_mixed = compactQuery.is_mixed
  }

  const handSet = new Set<string>()
  const pairsMode = compactQuery.pairs_mode as Mode | undefined
  const suitedMode = compactQuery.suited_mode as Mode | undefined
  const offsuitMode = compactQuery.offsuit_mode as Mode | undefined

  if (pairsMode === 'all') PAIR_VALUES.forEach(v => handSet.add(v))
  if (pairsMode === 'some') parseCsv(compactQuery.pairs).forEach(v => handSet.add(v))

  if (suitedMode === 'all') SUITED_VALUES.forEach(v => handSet.add(v))
  if (suitedMode === 'some') parseCsv(compactQuery.suited).forEach(v => handSet.add(v))

  if (offsuitMode === 'all') OFFSUIT_VALUES.forEach(v => handSet.add(v))
  if (offsuitMode === 'some') parseCsv(compactQuery.offsuit).forEach(v => handSet.add(v))

  if (handSet.size) q.hand = toCsv(Array.from(handSet))

  return q
}

export function isGlobalAll(selection: SelectionState, allowedValues: readonly string[]) {
  return modeFromSelection(selection, allowedValues) === 'all'
}

export function isGlobalNone(selection: SelectionState, allowedValues: readonly string[]) {
  return modeFromSelection(selection, allowedValues) === 'none'
}

export function isLeafChecked(selection: SelectionState, leafValue: string, allowedValues: readonly string[]) {
  return resolveSelectionSet(selection, allowedValues).has(leafValue)
}

export function toggleGroupAll(
  selection: SelectionState,
  groupValues: readonly string[],
  allowedValues: readonly string[]
) {
  const selectedSet = resolveSelectionSet(selection, allowedValues)
  groupValues.forEach(v => selectedSet.add(v))
  return selectionFromSet(selectedSet, allowedValues)
}

export function toggleGroupNone(
  selection: SelectionState,
  groupValues: readonly string[],
  allowedValues: readonly string[]
) {
  const selectedSet = resolveSelectionSet(selection, allowedValues)
  groupValues.forEach(v => selectedSet.delete(v))
  return selectionFromSet(selectedSet, allowedValues)
}

export function isGroupAllChecked(
  selection: SelectionState,
  groupValues: readonly string[],
  allowedValues: readonly string[]
) {
  const selectedSet = resolveSelectionSet(selection, allowedValues)
  return groupValues.every(v => selectedSet.has(v))
}

export function isGroupNoneChecked(
  selection: SelectionState,
  groupValues: readonly string[],
  allowedValues: readonly string[]
) {
  const selectedSet = resolveSelectionSet(selection, allowedValues)
  return groupValues.every(v => !selectedSet.has(v))
}

function buildSuitedGroups(): Group[] {
  return [
    { title: 'Aces', values: ['AKs', 'AQs', 'AJs', 'ATs', 'A9s', 'A8s', 'A7s', 'A6s', 'A5s', 'A4s', 'A3s', 'A2s'] },
    { title: 'Kings', values: ['KQs', 'KJs', 'KTs', 'K9s', 'K8s', 'K7s', 'K6s', 'K5s', 'K4s', 'K3s', 'K2s'] },
    { title: 'Queens', values: ['QJs', 'QTs', 'Q9s', 'Q8s', 'Q7s', 'Q6s', 'Q5s', 'Q4s', 'Q3s', 'Q2s'] },
    { title: 'Jacks', values: ['JTs', 'J9s', 'J8s', 'J7s', 'J6s', 'J5s', 'J4s', 'J3s', 'J2s'] },
    { title: 'Tens', values: ['T9s', 'T8s', 'T7s', 'T6s', 'T5s', 'T4s', 'T3s', 'T2s'] },
    { title: 'Nines', values: ['98s', '97s', '96s', '95s', '94s', '93s', '92s'] },
    { title: 'Eights', values: ['87s', '86s', '85s', '84s', '83s', '82s'] },
    { title: 'Sevens', values: ['76s', '75s', '74s', '73s', '72s'] },
    { title: 'Sixes', values: ['65s', '64s', '63s', '62s'] },
    { title: 'Fives', values: ['54s', '53s', '52s'] },
    { title: 'Fours', values: ['43s', '42s'] },
    { title: 'Threes', values: ['32s'] }
  ]
}

function buildOffsuitGroups(): Group[] {
  return [
    { title: 'Aces', values: ['AKo', 'AQo', 'AJo', 'ATo', 'A9o', 'A8o', 'A7o', 'A6o', 'A5o', 'A4o', 'A3o', 'A2o'] },
    { title: 'Kings', values: ['KQo', 'KJo', 'KTo', 'K9o', 'K8o', 'K7o', 'K6o', 'K5o', 'K4o', 'K3o', 'K2o'] },
    { title: 'Queens', values: ['QJo', 'QTo', 'Q9o', 'Q8o', 'Q7o', 'Q6o', 'Q5o', 'Q4o', 'Q3o', 'Q2o'] },
    { title: 'Jacks', values: ['JTo', 'J9o', 'J8o', 'J7o', 'J6o', 'J5o', 'J4o', 'J3o', 'J2o'] },
    { title: 'Tens', values: ['T9o', 'T8o', 'T7o', 'T6o', 'T5o', 'T4o', 'T3o', 'T2o'] },
    { title: 'Nines', values: ['98o', '97o', '96o', '95o', '94o', '93o', '92o'] },
    { title: 'Eights', values: ['87o', '86o', '85o', '84o', '83o', '82o'] },
    { title: 'Sevens', values: ['76o', '75o', '74o', '73o', '72o'] },
    { title: 'Sixes', values: ['65o', '64o', '63o', '62o'] },
    { title: 'Fives', values: ['54o', '53o', '52o'] },
    { title: 'Fours', values: ['43o', '42o'] },
    { title: 'Threes', values: ['32o'] }
  ]
}

export const SUITED_GROUPS = buildSuitedGroups()
export const OFFSUIT_GROUPS = buildOffsuitGroups()
export const SUITED_VALUES = SUITED_GROUPS.flatMap(g => g.values)
export const OFFSUIT_VALUES = OFFSUIT_GROUPS.flatMap(g => g.values)

export function decodeCompactFilterState(query: Record<string, string | undefined>): TrainingFilterState {
  const selectionFrom = (modeKey: string, valuesKey: string, allowedValues: readonly string[]) => {
    const mode = query[modeKey] as Mode | undefined
    if (mode === 'all') return [ALL_LABEL]
    if (mode === 'none') return [NONE_LABEL]
    if (mode === 'some') {
      const values = parseCsv(query[valuesKey]).filter(v => allowedValues.includes(v))
      return values.length ? values : [NONE_LABEL]
    }
    return [ALL_LABEL]
  }

  const mixedSelection = selectionFrom('mixed_mode', 'mixed', MIXED_VALUES)
  if (query.is_mixed === '1') {
    mixedSelection.splice(0, mixedSelection.length, 'Mixed')
  } else if (query.is_mixed === '0') {
    mixedSelection.splice(0, mixedSelection.length, 'Pure')
  }

  return {
    spot: selectionFrom('spot_mode', 'spot', SPOT_VALUES),
    stack: selectionFrom('stack_mode', 'stack_depth', STACK_VALUES),
    pairs: selectionFrom('pairs_mode', 'pairs', PAIR_VALUES),
    suited: selectionFrom('suited_mode', 'suited', SUITED_VALUES),
    offsuit: selectionFrom('offsuit_mode', 'offsuit', OFFSUIT_VALUES),
    mixed: mixedSelection,
    dominantAction: selectionFrom('dominant_mode', 'dominant_action', DOMINANT_ACTION_VALUES),
    limit: Math.max(1, Math.min(500, Number(query.limit) || 80)),
    sort: query.sort || '-exploitability_cost'
  }
}
