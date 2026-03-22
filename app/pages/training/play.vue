<script setup lang="ts">
import { computed, ref, watchEffect } from 'vue'
import { useRoute } from '#imports'
import NitroTable from '../../components/nitro/NitroTable.vue'

import type { Situations } from '../../types/directus'
import type { ActionKey } from '../../domain/poker/action-keys'
import type { UserAnswer } from '../../domain/training/validate-nitro'
import { minRaiseBb } from '../../domain/poker/nitro-slider'
import { evaluateSituationAnswer, type EvaluationResult } from '../../domain/training/evaluate'
import {
  buildApiQueryFromCompact,
  buildCompactFilterQuery,
  createDefaultSelection,
  decodeCompactFilterState,
  isAnyCategoryNone
} from '../../utils/training-filters'

definePageMeta({ ssr: false })

function q1(v: unknown): string | undefined {
  if (typeof v === 'string') return v
  if (Array.isArray(v)) return typeof v[0] === 'string' ? v[0] : undefined
  return undefined
}

const route = useRoute()

const compactQuery = computed<Record<string, string>>(() => {
  const raw: Record<string, string | undefined> = {
    limit: q1(route.query.limit),
    sort: q1(route.query.sort),
    spot_mode: q1(route.query.spot_mode),
    spot: q1(route.query.spot),
    stack_mode: q1(route.query.stack_mode),
    stack_depth: q1(route.query.stack_depth),
    pairs_mode: q1(route.query.pairs_mode),
    pairs: q1(route.query.pairs),
    suited_mode: q1(route.query.suited_mode),
    suited: q1(route.query.suited),
    offsuit_mode: q1(route.query.offsuit_mode),
    offsuit: q1(route.query.offsuit),
    mixed_mode: q1(route.query.mixed_mode),
    mixed: q1(route.query.mixed),
    dominant_mode: q1(route.query.dominant_mode),
    dominant_action: q1(route.query.dominant_action),
    is_mixed: q1(route.query.is_mixed)
  }

  const hasCompactModes = ['spot_mode', 'stack_mode', 'pairs_mode', 'suited_mode', 'offsuit_mode', 'mixed_mode', 'dominant_mode']
    .some(k => !!raw[k])

  if (hasCompactModes) {
    const state = decodeCompactFilterState(raw)
    return buildCompactFilterQuery(state)
  }

  // Backward compatibility with legacy URL format.
  const fallbackState = {
    spot: raw.spot ? raw.spot.split(',').filter(Boolean) : createDefaultSelection(),
    stack: raw.stack_depth ? raw.stack_depth.split(',').filter(Boolean) : createDefaultSelection(),
    pairs: createDefaultSelection(),
    suited: createDefaultSelection(),
    offsuit: createDefaultSelection(),
    mixed: raw.is_mixed === '1' ? ['Mixed'] : raw.is_mixed === '0' ? ['Pure'] : createDefaultSelection(),
    dominantAction: raw.dominant_action ? raw.dominant_action.split(',').filter(Boolean) : createDefaultSelection(),
    limit: Number(raw.limit || 80),
    sort: raw.sort || '-exploitability_cost'
  }

  return buildCompactFilterQuery(fallbackState)
})

const query = computed<Record<string, string>>(() => {
  if (isAnyCategoryNone(compactQuery.value)) {
    return { limit: '1', sort: '-exploitability_cost', hand: '__none__' }
  }
  return buildApiQueryFromCompact(compactQuery.value)
})

const { data, pending, error } = await useFetch<Situations[]>('/api/situations', {
  query,
  watch: [query]
})

const deck = computed(() => data.value ?? [])
const cursor = ref(0)
const current = computed(() => deck.value[cursor.value] ?? null)
const available = computed<ActionKey[]>(() => (current.value?.available_actions ?? []) as ActionKey[])

const raisePanelOpen = ref(false)
const selectedRaiseBb = ref<number | null>(null)

watchEffect(() => {
  if (!available.value.length) {
    selectedRaiseBb.value = null
    return
  }
  selectedRaiseBb.value = minRaiseBb(available.value)
})

watchEffect(() => {
  if (cursor.value >= deck.value.length) {
    cursor.value = 0
  }
})

const feedback = ref<EvaluationResult | null>(null)
const answered = ref(false)

const stackDepth = computed(() => Number(current.value?.stack_depth ?? query.value.stack_depth ?? 0) || 0)
const heroName = 'dreambrother'
const villainName = 'VILAIN'

const heroStackBb = computed(() => stackDepth.value)
const villainStackBb = computed(() => stackDepth.value)
const TABLE_SPOTS = ['SB_Open', 'SB_Open_Call', 'SB_Open_R2', 'SB_Open_RAI'] as const
type TableSpot = (typeof TABLE_SPOTS)[number]
const tableSpot = computed<TableSpot>(() => {
  const raw = current.value?.spot
  return TABLE_SPOTS.includes(raw as TableSpot) ? (raw as TableSpot) : 'SB_Open'
})
const tableHeroHand = computed(() => current.value?.hand ?? '')

function submit(user: UserAnswer) {
  if (!current.value || answered.value) return

  const result = evaluateSituationAnswer(current.value, user)
  feedback.value = result
  answered.value = true
}

function nextSituation() {
  if (cursor.value < deck.value.length - 1) {
    cursor.value++
    feedback.value = null
    answered.value = false
    raisePanelOpen.value = false
  }
}

function restartTraining() {
  cursor.value = 0
  feedback.value = null
  answered.value = false
  raisePanelOpen.value = false
}

function onRaise(key: `RAISE_${string}`) {
  submit({ type: 'RAISE', key })
}

function onAllIn() {
  raisePanelOpen.value = false
  submit({ type: 'ALLIN' })
}
</script>

<template>
  <div
    v-if="pending"
    class="p-6 text-white bg-black"
  >
    Loading...
  </div>

  <div
    v-else-if="error"
    class="p-6 text-red-500 bg-black"
  >
    Error loading situation: {{ String(error) }}
  </div>

  <div
    v-else-if="!current"
    class="p-6 text-white bg-black"
  >
    No situation (check your filters / dataset)
  </div>

  <div
    v-else
    class="relative"
  >
    <NitroTable
      :situation-id="current.id"
      :spot="tableSpot"
      :stack-depth="stackDepth"
      :available="available"
      :raise-panel-open="raisePanelOpen"
      :selected-raise-bb="selectedRaiseBb"
      :hero-name="heroName"
      :hero-stack-bb="heroStackBb"
      :hero-hand="tableHeroHand"
      :villain-name="villainName"
      :villain-stack-bb="villainStackBb"
      :villain-has-cards="true"
      :pot-total-bb="null"
      :call-amount-bb="null"
      :raise="onRaise"
      @close-raise-panel="raisePanelOpen = false"
      @toggle-raise-panel="raisePanelOpen = !raisePanelOpen"
      @select-raise-bb="(bb) => (selectedRaiseBb = bb)"
      @allin="onAllIn"
      @fold="submit({ type: 'FOLD' })"
      @call="submit({ type: 'CALL' })"
      @check="submit({ type: 'CHECK' })"
    />

    <div class="absolute top-3 left-3 z-50 bg-black/65 text-white rounded-xl px-3 py-2 text-xs">
      #{{ cursor + 1 }} / {{ deck.length }} · {{ current.spot }} · {{ current.hand }}
    </div>

    <div class="absolute top-3 right-3 z-50 flex gap-2">
      <UButton
        to="/"
        color="neutral"
        variant="solid"
      >
        Home
      </UButton>
      <UButton
        to="/training"
        color="primary"
        variant="solid"
      >
        Training
      </UButton>
    </div>

    <div
      v-if="feedback"
      class="absolute inset-x-3 top-16 z-50 rounded-2xl border border-white/10 bg-black/80 text-white p-4 shadow-2xl"
    >
      <div class="font-bold mb-2">
        {{ feedback.isCorrect ? 'Correct' : 'Erreur' }}
      </div>
      <div class="text-sm opacity-90">
        Ton action : <b>{{ feedback.chosenAction }}</b>
      </div>
      <div class="text-sm opacity-90">
        Action attendue : <b>{{ feedback.expectedAction }}</b>
      </div>
      <div
        v-if="feedback.chosenFreq !== null"
        class="text-sm opacity-90"
      >
        Fréquence choisie : <b>{{ feedback.chosenFreq }}</b>
      </div>
      <div
        v-if="feedback.expectedFreq !== null"
        class="text-sm opacity-90"
      >
        Fréquence attendue : <b>{{ feedback.expectedFreq }}</b>
      </div>
      <div
        v-if="feedback.chosenEv !== null"
        class="text-sm opacity-90"
      >
        EV choisie : <b>{{ feedback.chosenEv }}</b>
      </div>
      <div
        v-if="feedback.bestEv !== null"
        class="text-sm opacity-90"
      >
        EV optimale : <b>{{ feedback.bestEv }}</b>
      </div>
      <div
        v-if="feedback.evLoss !== null"
        class="text-sm opacity-90"
      >
        EV loss : <b>{{ feedback.evLoss }}</b>
      </div>

      <div class="mt-3 flex gap-2">
        <UButton
          v-if="cursor < deck.length - 1"
          @click="nextSituation"
        >
          Next
        </UButton>

        <UButton
          v-else
          @click="restartTraining"
        >
          Restart
        </UButton>
      </div>
    </div>
  </div>
</template>
