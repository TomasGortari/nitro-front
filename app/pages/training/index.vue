<script setup lang="ts">
import type { Situations } from '../../types/directus'
import {
  ALL_LABEL,
  NONE_LABEL,
  DOMINANT_ACTION_VALUES,
  MIXED_VALUES,
  OFFSUIT_GROUPS,
  OFFSUIT_VALUES,
  PAIR_VALUES,
  SPOT_VALUES,
  STACK_VALUES,
  SUITED_GROUPS,
  SUITED_VALUES,
  buildApiQueryFromCompact,
  buildCompactFilterQuery,
  createDefaultSelection,
  isGlobalAll,
  isGlobalNone,
  isGroupAllChecked,
  isGroupNoneChecked,
  isLeafChecked,
  isAnyCategoryNone,
  toggleGroupAll,
  toggleGroupNone,
  toggleSelection,
  type SelectionState
} from '../../utils/training-filters'

type SectionKey = 'spot' | 'stack' | 'pairs' | 'suited' | 'offsuit' | 'mixed' | 'dominant'

const selectedSpots = ref<SelectionState>(createDefaultSelection())
const selectedStacks = ref<SelectionState>(createDefaultSelection())
const selectedSuited = ref<SelectionState>(createDefaultSelection())
const selectedOffsuit = ref<SelectionState>(createDefaultSelection())
const selectedPairs = ref<SelectionState>(createDefaultSelection())
const selectedMixed = ref<SelectionState>(createDefaultSelection())
const selectedDominant = ref<SelectionState>(createDefaultSelection())
const limit = ref(80)

const openSections = ref<Record<SectionKey, boolean>>({
  spot: true,
  stack: true,
  pairs: false,
  suited: false,
  offsuit: false,
  mixed: true,
  dominant: false
})

const compactQuery = computed(() => buildCompactFilterQuery({
  spot: selectedSpots.value,
  stack: selectedStacks.value,
  suited: selectedSuited.value,
  offsuit: selectedOffsuit.value,
  pairs: selectedPairs.value,
  mixed: selectedMixed.value,
  dominantAction: selectedDominant.value,
  limit: limit.value,
  sort: '-exploitability_cost'
}))

const apiQuery = computed(() => {
  if (isAnyCategoryNone(compactQuery.value)) return { limit: '1', sort: '-exploitability_cost', hand: '__none__' }
  return buildApiQueryFromCompact(compactQuery.value)
})

const { data, pending, error, refresh } = await useFetch<Situations[]>('/api/situations', {
  query: apiQuery,
  watch: false
})

const playLink = computed(() => {
  const qs = new URLSearchParams(compactQuery.value).toString()
  return `/training/play?${qs}`
})

function toggleSpot(value: string) {
  selectedSpots.value = toggleSelection(selectedSpots.value, value, SPOT_VALUES)
}
function toggleStack(value: string) {
  selectedStacks.value = toggleSelection(selectedStacks.value, value, STACK_VALUES)
}
function togglePair(value: string) {
  selectedPairs.value = toggleSelection(selectedPairs.value, value, PAIR_VALUES)
}
function toggleSuited(value: string) {
  selectedSuited.value = toggleSelection(selectedSuited.value, value, SUITED_VALUES)
}
function toggleOffsuit(value: string) {
  selectedOffsuit.value = toggleSelection(selectedOffsuit.value, value, OFFSUIT_VALUES)
}
function toggleMixed(value: string) {
  selectedMixed.value = toggleSelection(selectedMixed.value, value, MIXED_VALUES)
}
function toggleDominant(value: string) {
  selectedDominant.value = toggleSelection(selectedDominant.value, value, DOMINANT_ACTION_VALUES)
}
function toggleSuitedGroupAll(groupValues: string[]) {
  selectedSuited.value = toggleGroupAll(selectedSuited.value, groupValues, SUITED_VALUES)
}
function toggleSuitedGroupNone(groupValues: string[]) {
  selectedSuited.value = toggleGroupNone(selectedSuited.value, groupValues, SUITED_VALUES)
}
function toggleOffsuitGroupAll(groupValues: string[]) {
  selectedOffsuit.value = toggleGroupAll(selectedOffsuit.value, groupValues, OFFSUIT_VALUES)
}
function toggleOffsuitGroupNone(groupValues: string[]) {
  selectedOffsuit.value = toggleGroupNone(selectedOffsuit.value, groupValues, OFFSUIT_VALUES)
}

function toggleSection(section: SectionKey) {
  openSections.value[section] = !openSections.value[section]
}

function categorySummary(selection: SelectionState, values: readonly string[]) {
  if (isGlobalAll(selection, values)) return 'Tous'
  if (isGlobalNone(selection, values)) return 'Aucun'
  const count = values.filter(v => isLeafChecked(selection, v, values)).length
  return `${count} selected`
}

function resetFilters() {
  selectedSpots.value = createDefaultSelection()
  selectedStacks.value = createDefaultSelection()
  selectedSuited.value = createDefaultSelection()
  selectedOffsuit.value = createDefaultSelection()
  selectedPairs.value = createDefaultSelection()
  selectedMixed.value = createDefaultSelection()
  selectedDominant.value = createDefaultSelection()
  limit.value = 80
  refresh()
}
</script>

<template>
  <div class="p-6 space-y-6">
    <div class="flex items-center justify-between">
      <h1 class="text-2xl font-bold">
        Training
      </h1>
      <UButton
        to="/"
        variant="ghost"
      >
        Home
      </UButton>
    </div>

    <UCard>
      <div class="space-y-6">
        <div class="space-y-3">
          <button
            class="w-full flex items-center justify-between text-left font-semibold"
            @click="toggleSection('spot')"
          >
            <span>Spot</span>
            <span class="text-xs opacity-70">{{ categorySummary(selectedSpots, SPOT_VALUES) }} · {{ openSections.spot ? '▼' : '▶' }}</span>
          </button>
          <div
            v-if="openSections.spot"
            class="grid grid-cols-1 md:grid-cols-2 gap-4"
          >
            <div>
              <div class="text-xs uppercase opacity-60 mb-2">
                Global
              </div>
              <div class="space-y-2">
                <label class="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    :checked="isGlobalAll(selectedSpots, SPOT_VALUES)"
                    @change="toggleSpot(ALL_LABEL)"
                  >
                  <span>{{ ALL_LABEL }}</span>
                </label>
                <label class="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    :checked="isGlobalNone(selectedSpots, SPOT_VALUES)"
                    @change="toggleSpot(NONE_LABEL)"
                  >
                  <span>{{ NONE_LABEL }}</span>
                </label>
              </div>
            </div>
            <div>
              <div class="text-xs uppercase opacity-60 mb-2">
                Specific
              </div>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <label
                  v-for="item in SPOT_VALUES"
                  :key="item"
                  class="flex items-center gap-2 text-sm"
                >
                  <input
                    type="checkbox"
                    :checked="isLeafChecked(selectedSpots, item, SPOT_VALUES)"
                    @change="toggleSpot(item)"
                  >
                  <span>{{ item }}</span>
                </label>
              </div>
            </div>
          </div>
        </div>

        <div class="space-y-3">
          <button
            class="w-full flex items-center justify-between text-left font-semibold"
            @click="toggleSection('stack')"
          >
            <span>Stack (bb)</span>
            <span class="text-xs opacity-70">{{ categorySummary(selectedStacks, STACK_VALUES) }} · {{ openSections.stack ? '▼' : '▶' }}</span>
          </button>
          <div
            v-if="openSections.stack"
            class="grid grid-cols-1 md:grid-cols-2 gap-4"
          >
            <div>
              <div class="text-xs uppercase opacity-60 mb-2">
                Global
              </div>
              <div class="space-y-2">
                <label class="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    :checked="isGlobalAll(selectedStacks, STACK_VALUES)"
                    @change="toggleStack(ALL_LABEL)"
                  >
                  <span>{{ ALL_LABEL }}</span>
                </label>
                <label class="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    :checked="isGlobalNone(selectedStacks, STACK_VALUES)"
                    @change="toggleStack(NONE_LABEL)"
                  >
                  <span>{{ NONE_LABEL }}</span>
                </label>
              </div>
            </div>
            <div>
              <div class="text-xs uppercase opacity-60 mb-2">
                Specific
              </div>
              <div class="grid grid-cols-2 sm:grid-cols-3 gap-2">
                <label
                  v-for="item in STACK_VALUES"
                  :key="item"
                  class="flex items-center gap-2 text-sm"
                >
                  <input
                    type="checkbox"
                    :checked="isLeafChecked(selectedStacks, item, STACK_VALUES)"
                    @change="toggleStack(item)"
                  >
                  <span>{{ item }}</span>
                </label>
              </div>
            </div>
          </div>
        </div>

        <div class="space-y-3">
          <button
            class="w-full flex items-center justify-between text-left font-semibold"
            @click="toggleSection('pairs')"
          >
            <span>Hands paires</span>
            <span class="text-xs opacity-70">{{ categorySummary(selectedPairs, PAIR_VALUES) }} · {{ openSections.pairs ? '▼' : '▶' }}</span>
          </button>
          <div
            v-if="openSections.pairs"
            class="grid grid-cols-1 md:grid-cols-2 gap-4"
          >
            <div>
              <div class="text-xs uppercase opacity-60 mb-2">
                Global
              </div>
              <div class="space-y-2">
                <label class="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    :checked="isGlobalAll(selectedPairs, PAIR_VALUES)"
                    @change="togglePair(ALL_LABEL)"
                  >
                  <span>{{ ALL_LABEL }}</span>
                </label>
                <label class="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    :checked="isGlobalNone(selectedPairs, PAIR_VALUES)"
                    @change="togglePair(NONE_LABEL)"
                  >
                  <span>{{ NONE_LABEL }}</span>
                </label>
              </div>
            </div>
            <div>
              <div class="text-xs uppercase opacity-60 mb-2">
                Specific
              </div>
              <div class="grid grid-cols-3 sm:grid-cols-4 gap-2">
                <label
                  v-for="item in PAIR_VALUES"
                  :key="item"
                  class="flex items-center gap-2 text-sm"
                >
                  <input
                    type="checkbox"
                    :checked="isLeafChecked(selectedPairs, item, PAIR_VALUES)"
                    @change="togglePair(item)"
                  >
                  <span>{{ item }}</span>
                </label>
              </div>
            </div>
          </div>
        </div>

        <div class="space-y-3">
          <button
            class="w-full flex items-center justify-between text-left font-semibold"
            @click="toggleSection('suited')"
          >
            <span>Hands suited</span>
            <span class="text-xs opacity-70">{{ categorySummary(selectedSuited, SUITED_VALUES) }} · {{ openSections.suited ? '▼' : '▶' }}</span>
          </button>
          <div
            v-if="openSections.suited"
            class="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-4 gap-4"
          >
            <div>
              <div class="text-xs uppercase opacity-60 mb-2">
                Global
              </div>
              <div class="space-y-2">
                <label class="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    :checked="isGlobalAll(selectedSuited, SUITED_VALUES)"
                    @change="toggleSuited(ALL_LABEL)"
                  >
                  <span>{{ ALL_LABEL }}</span>
                </label>
                <label class="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    :checked="isGlobalNone(selectedSuited, SUITED_VALUES)"
                    @change="toggleSuited(NONE_LABEL)"
                  >
                  <span>{{ NONE_LABEL }}</span>
                </label>
              </div>
            </div>
            <div
              v-for="group in SUITED_GROUPS"
              :key="group.title"
            >
              <div class="text-xs uppercase opacity-60 mb-2">
                {{ group.title }}
              </div>
              <div class="space-y-2">
                <label class="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    :checked="isGroupAllChecked(selectedSuited, group.values, SUITED_VALUES)"
                    @change="toggleSuitedGroupAll(group.values)"
                  >
                  <span>{{ ALL_LABEL }}</span>
                </label>
                <label class="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    :checked="isGroupNoneChecked(selectedSuited, group.values, SUITED_VALUES)"
                    @change="toggleSuitedGroupNone(group.values)"
                  >
                  <span>{{ NONE_LABEL }}</span>
                </label>
                <label
                  v-for="item in group.values"
                  :key="item"
                  class="flex items-center gap-2 text-sm"
                >
                  <input
                    type="checkbox"
                    :checked="isLeafChecked(selectedSuited, item, SUITED_VALUES)"
                    @change="toggleSuited(item)"
                  >
                  <span>{{ item }}</span>
                </label>
              </div>
            </div>
          </div>
        </div>

        <div class="space-y-3">
          <button
            class="w-full flex items-center justify-between text-left font-semibold"
            @click="toggleSection('offsuit')"
          >
            <span>Hands offsuit</span>
            <span class="text-xs opacity-70">{{ categorySummary(selectedOffsuit, OFFSUIT_VALUES) }} · {{ openSections.offsuit ? '▼' : '▶' }}</span>
          </button>
          <div
            v-if="openSections.offsuit"
            class="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-4 gap-4"
          >
            <div>
              <div class="text-xs uppercase opacity-60 mb-2">
                Global
              </div>
              <div class="space-y-2">
                <label class="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    :checked="isGlobalAll(selectedOffsuit, OFFSUIT_VALUES)"
                    @change="toggleOffsuit(ALL_LABEL)"
                  >
                  <span>{{ ALL_LABEL }}</span>
                </label>
                <label class="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    :checked="isGlobalNone(selectedOffsuit, OFFSUIT_VALUES)"
                    @change="toggleOffsuit(NONE_LABEL)"
                  >
                  <span>{{ NONE_LABEL }}</span>
                </label>
              </div>
            </div>
            <div
              v-for="group in OFFSUIT_GROUPS"
              :key="group.title"
            >
              <div class="text-xs uppercase opacity-60 mb-2">
                {{ group.title }}
              </div>
              <div class="space-y-2">
                <label class="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    :checked="isGroupAllChecked(selectedOffsuit, group.values, OFFSUIT_VALUES)"
                    @change="toggleOffsuitGroupAll(group.values)"
                  >
                  <span>{{ ALL_LABEL }}</span>
                </label>
                <label class="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    :checked="isGroupNoneChecked(selectedOffsuit, group.values, OFFSUIT_VALUES)"
                    @change="toggleOffsuitGroupNone(group.values)"
                  >
                  <span>{{ NONE_LABEL }}</span>
                </label>
                <label
                  v-for="item in group.values"
                  :key="item"
                  class="flex items-center gap-2 text-sm"
                >
                  <input
                    type="checkbox"
                    :checked="isLeafChecked(selectedOffsuit, item, OFFSUIT_VALUES)"
                    @change="toggleOffsuit(item)"
                  >
                  <span>{{ item }}</span>
                </label>
              </div>
            </div>
          </div>
        </div>

        <div class="space-y-3">
          <button
            class="w-full flex items-center justify-between text-left font-semibold"
            @click="toggleSection('mixed')"
          >
            <span>Mixed</span>
            <span class="text-xs opacity-70">{{ categorySummary(selectedMixed, MIXED_VALUES) }} · {{ openSections.mixed ? '▼' : '▶' }}</span>
          </button>
          <div
            v-if="openSections.mixed"
            class="grid grid-cols-1 md:grid-cols-2 gap-4"
          >
            <div>
              <div class="text-xs uppercase opacity-60 mb-2">
                Global
              </div>
              <div class="space-y-2">
                <label class="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    :checked="isGlobalAll(selectedMixed, MIXED_VALUES)"
                    @change="toggleMixed(ALL_LABEL)"
                  >
                  <span>{{ ALL_LABEL }}</span>
                </label>
                <label class="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    :checked="isGlobalNone(selectedMixed, MIXED_VALUES)"
                    @change="toggleMixed(NONE_LABEL)"
                  >
                  <span>{{ NONE_LABEL }}</span>
                </label>
              </div>
            </div>
            <div>
              <div class="text-xs uppercase opacity-60 mb-2">
                Specific
              </div>
              <div class="space-y-2">
                <label
                  v-for="item in MIXED_VALUES"
                  :key="item"
                  class="flex items-center gap-2 text-sm"
                >
                  <input
                    type="checkbox"
                    :checked="isLeafChecked(selectedMixed, item, MIXED_VALUES)"
                    @change="toggleMixed(item)"
                  >
                  <span>{{ item }}</span>
                </label>
              </div>
            </div>
          </div>
        </div>

        <div class="space-y-3">
          <button
            class="w-full flex items-center justify-between text-left font-semibold"
            @click="toggleSection('dominant')"
          >
            <span>Dominant action</span>
            <span class="text-xs opacity-70">{{ categorySummary(selectedDominant, DOMINANT_ACTION_VALUES) }} · {{ openSections.dominant ? '▼' : '▶' }}</span>
          </button>
          <div
            v-if="openSections.dominant"
            class="grid grid-cols-1 md:grid-cols-2 gap-4"
          >
            <div>
              <div class="text-xs uppercase opacity-60 mb-2">
                Global
              </div>
              <div class="space-y-2">
                <label class="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    :checked="isGlobalAll(selectedDominant, DOMINANT_ACTION_VALUES)"
                    @change="toggleDominant(ALL_LABEL)"
                  >
                  <span>{{ ALL_LABEL }}</span>
                </label>
                <label class="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    :checked="isGlobalNone(selectedDominant, DOMINANT_ACTION_VALUES)"
                    @change="toggleDominant(NONE_LABEL)"
                  >
                  <span>{{ NONE_LABEL }}</span>
                </label>
              </div>
            </div>
            <div>
              <div class="text-xs uppercase opacity-60 mb-2">
                Specific
              </div>
              <div class="grid grid-cols-2 sm:grid-cols-3 gap-2">
                <label
                  v-for="item in DOMINANT_ACTION_VALUES"
                  :key="item"
                  class="flex items-center gap-2 text-sm"
                >
                  <input
                    type="checkbox"
                    :checked="isLeafChecked(selectedDominant, item, DOMINANT_ACTION_VALUES)"
                    @change="toggleDominant(item)"
                  >
                  <span>{{ item }}</span>
                </label>
              </div>
            </div>
          </div>
        </div>

        <div class="mt-4 flex items-center gap-3">
          <UButton
            :loading="pending"
            @click="() => refresh()"
          >
            Apply
          </UButton>

          <UButton
            :to="playLink"
            variant="solid"
          >
            Play
          </UButton>

          <UButton
            variant="soft"
            @click="resetFilters"
          >
            Reset
          </UButton>

          <div class="ml-auto flex items-center gap-2">
            <span class="text-sm opacity-70">Limit</span>
            <UInput
              v-model.number="limit"
              type="number"
              class="w-24"
            />
          </div>
        </div>
      </div>
    </UCard>

    <UAlert
      v-if="error"
      color="error"
      title="API error"
      :description="String(error)"
    />

    <UCard v-else>
      <div class="flex items-center justify-between mb-3">
        <div class="text-sm opacity-70">
          Results: {{ data?.length ?? 0 }}
        </div>
      </div>

      <div
        v-if="pending"
        class="space-y-2"
      >
        <USkeleton class="h-10 w-full" />
        <USkeleton class="h-10 w-full" />
        <USkeleton class="h-10 w-full" />
      </div>

      <div
        v-else
        class="space-y-2"
      >
        <UCard
          v-for="s in data"
          :key="s.id"
        >
          <div class="flex items-center justify-between gap-4">
            <div class="space-y-1">
              <div class="font-semibold">
                {{ s.spot }} · {{ s.stack_depth }}bb · {{ s.hand }}
              </div>
              <div class="text-xs opacity-70">
                dom: {{ s.dominant_action }} ·
                gap: {{ s.ev_gap }} ·
                cost: {{ s.exploitability_cost }}
              </div>
            </div>

            <UBadge :color="s.is_mixed ? 'warning' : 'success'">
              {{ s.is_mixed ? 'MIX' : 'PURE' }}
            </UBadge>
          </div>
        </UCard>
      </div>
    </UCard>
  </div>
</template>
