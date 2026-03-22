<script setup lang="ts">
import { computed, ref, onMounted, onBeforeUnmount, watchEffect } from 'vue'
import NitroTable from '../components/nitro/NitroTable.vue'

import type { Situations } from '../types/directus'
import type { ActionKey } from '../domain/poker/action-keys'
import type { UserAnswer } from '../domain/training/validate-nitro'
import { minRaiseBb } from '../domain/poker/nitro-slider'
import { evaluateSituationAnswer, type EvaluationResult } from '../domain/training/evaluate'

definePageMeta({ ssr: false })

type TrialStatus = 'idle' | 'running' | 'paused' | 'failed' | 'completed'

const router = useRouter()

const status = ref<TrialStatus>('idle')
const loading = ref(false)
const errorMsg = ref<string | null>(null)

const deck = ref<Situations[]>([])
const cursor = ref(0)
const seed = ref<number | null>(null)

const failure = ref<EvaluationResult | null>(null)

const startedAt = ref<number | null>(null)
const elapsedMs = ref(0)
let intervalId: ReturnType<typeof setInterval> | null = null

const raisePanelOpen = ref(false)
const selectedRaiseBb = ref<number | null>(null)

const storageKey = 'trial_v1_global_hu'

function mulberry32(a: number) {
  return function () {
    let t = (a += 0x6D2B79F5)
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function shuffleInPlace<T>(arr: T[], seedNum: number) {
  const rng = mulberry32(seedNum >>> 0)
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
}

function formatMs(ms: number) {
  const total = Math.max(0, Math.floor(ms))
  const sec = Math.floor(total / 1000)
  const m = Math.floor(sec / 60)
  const s = sec % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

const current = computed(() => deck.value[cursor.value] ?? null)
const available = computed<ActionKey[]>(() => (current.value?.available_actions ?? []) as ActionKey[])

watchEffect(() => {
  if (!available.value.length) {
    selectedRaiseBb.value = null
    return
  }
  selectedRaiseBb.value = minRaiseBb(available.value)
})

const displayElapsed = computed(() => {
  if (status.value === 'running' && startedAt.value != null) {
    return elapsedMs.value + (Date.now() - startedAt.value)
  }
  return elapsedMs.value
})

function startTicker() {
  stopTicker()
  intervalId = setInterval(() => {}, 250)
}

function stopTicker() {
  if (intervalId) clearInterval(intervalId)
  intervalId = null
}

function saveState() {
  localStorage.setItem(storageKey, JSON.stringify({
    status: status.value,
    cursor: cursor.value,
    elapsedMs: elapsedMs.value,
    seed: seed.value,
    updatedAt: Date.now()
  }))
}

function loadState() {
  const raw = localStorage.getItem(storageKey)
  if (!raw) return

  try {
    const parsed = JSON.parse(raw)

    if (parsed?.status) status.value = parsed.status
    if (typeof parsed.cursor === 'number') cursor.value = parsed.cursor
    if (typeof parsed.elapsedMs === 'number') elapsedMs.value = parsed.elapsedMs
    if (typeof parsed.seed === 'number') seed.value = parsed.seed

    if (status.value === 'failed' || status.value === 'completed') {
      status.value = 'idle'
      cursor.value = 0
      elapsedMs.value = 0
      failure.value = null
    }

    if (status.value === 'running') {
      status.value = 'paused'
    }
  } catch {}
}

async function loadDeckAll() {
  loading.value = true
  errorMsg.value = null

  try {
    const res = await $fetch<Situations[]>('/api/situations', {
      query: {
        limit: '-1',
        sort: '-exploitability_cost'
      }
    })

    if (!Array.isArray(res) || res.length === 0) {
      throw new Error('Aucune situation trouvée dans la base.')
    }

    deck.value = res
    loadState()

    if (seed.value != null) {
      const copy = [...deck.value]
      shuffleInPlace(copy, seed.value)
      deck.value = copy
    }

    if (cursor.value >= deck.value.length) {
      cursor.value = 0
    }

    if (status.value === 'running') {
      status.value = 'paused'
    }
  } catch (e: any) {
    errorMsg.value = e?.message ?? String(e)
  } finally {
    loading.value = false
  }
}

function startTrial() {
  if (!deck.value.length) return

  if (seed.value == null) {
    seed.value = Math.floor(Math.random() * 1_000_000_000)
    const copy = [...deck.value]
    shuffleInPlace(copy, seed.value)
    deck.value = copy
    cursor.value = 0
    elapsedMs.value = 0
  }

  failure.value = null
  status.value = 'running'
  startedAt.value = Date.now()
  startTicker()
  saveState()
}

function pauseTrial() {
  if (status.value !== 'running') return
  if (startedAt.value != null) {
    elapsedMs.value += Date.now() - startedAt.value
  }
  startedAt.value = null
  status.value = 'paused'
  stopTicker()
  saveState()
}

function resumeTrial() {
  if (status.value !== 'paused') return
  status.value = 'running'
  startedAt.value = Date.now()
  startTicker()
  saveState()
}

function newRun() {
  pauseTrial()
  seed.value = Math.floor(Math.random() * 1_000_000_000)
  const copy = [...deck.value]
  shuffleInPlace(copy, seed.value)
  deck.value = copy
  cursor.value = 0
  elapsedMs.value = 0
  failure.value = null
  status.value = 'idle'
  saveState()
}

function submit(user: UserAnswer) {
  if (status.value !== 'running' || !current.value) return

  const result = evaluateSituationAnswer(current.value, user)

  if (!result.isCorrect) {
    if (startedAt.value != null) {
      elapsedMs.value += Date.now() - startedAt.value
    }
    startedAt.value = null
    stopTicker()
    failure.value = result
    status.value = 'failed'
    saveState()
    return
  }

  if (cursor.value >= deck.value.length - 1) {
    if (startedAt.value != null) {
      elapsedMs.value += Date.now() - startedAt.value
    }
    startedAt.value = null
    stopTicker()
    status.value = 'completed'
    saveState()
    return
  }

  cursor.value++
  raisePanelOpen.value = false
  saveState()
}

function onRaise(key: `RAISE_${string}`) {
  submit({ type: 'RAISE', key })
}

function onAllIn() {
  raisePanelOpen.value = false
  submit({ type: 'ALLIN' })
}

function goHome() {
  router.push('/')
}

const statusColor = computed(() => {
  if (status.value === 'running') return 'primary'
  if (status.value === 'paused') return 'warning'
  if (status.value === 'idle') return 'success'
  if (status.value === 'failed') return 'error'
  return 'success'
})

onMounted(loadDeckAll)
onBeforeUnmount(stopTicker)
</script>

<template>
  <div
    v-if="loading"
    class="p-6 text-white bg-black"
  >
    Loading...
  </div>

  <div
    v-else-if="errorMsg"
    class="p-6 text-red-500 bg-black"
  >
    {{ errorMsg }}
  </div>

  <div
    v-else-if="!current"
    class="p-6 text-white bg-black"
  >
    Aucune situation.
  </div>

  <div
    v-else
    class="relative"
  >
    <NitroTable
      :situation-id="current.id"
      :spot="current.spot"
      :stack-depth="current.stack_depth"
      :available="available"
      :raise-panel-open="raisePanelOpen"
      :selected-raise-bb="selectedRaiseBb"
      :hero-name="'dreambrother'"
      :hero-stack-bb="current.stack_depth"
      :hero-hand="current.hand"
      :villain-name="'VILAIN'"
      :villain-stack-bb="current.stack_depth"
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
      Trial · {{ status }}<br>
      #{{ cursor + 1 }}/{{ deck.length }} · {{ formatMs(displayElapsed) }}
    </div>

    <div class="absolute top-16 left-3 z-50 flex flex-wrap gap-2">
      <UButton
        color="neutral"
        variant="solid"
        @click="goHome"
      >
        Home
      </UButton>

      <UButton
        v-if="status === 'idle'"
        color="success"
        variant="solid"
        @click="startTrial"
      >
        Start
      </UButton>

      <UButton
        v-else-if="status === 'paused'"
        color="warning"
        variant="solid"
        @click="resumeTrial"
      >
        Resume
      </UButton>

      <UButton
        v-else-if="status === 'running'"
        color="primary"
        variant="solid"
        @click="pauseTrial"
      >
        Pause
      </UButton>

      <UButton
        color="neutral"
        variant="solid"
        @click="newRun"
      >
        New run
      </UButton>
    </div>

    <div
      v-if="status === 'failed' && failure"
      class="absolute inset-x-3 top-28 z-50 rounded-2xl border border-red-500/30 bg-black/85 text-white p-4 shadow-2xl"
    >
      <div class="font-bold mb-2 text-red-400">
        Trial failed
      </div>
      <div class="text-sm">
        Ton action : <b>{{ failure.chosenAction }}</b>
      </div>
      <div class="text-sm">
        Action attendue : <b>{{ failure.expectedAction }}</b>
      </div>
      <div
        v-if="failure.evLoss !== null"
        class="text-sm"
      >
        EV loss : <b>{{ failure.evLoss }}</b>
      </div>
      <div class="mt-3 flex gap-2">
        <UButton
          color="success"
          variant="solid"
          @click="newRun"
        >
          Restart
        </UButton>
      </div>
    </div>

    <div
      v-if="status === 'completed'"
      class="absolute inset-x-3 top-28 z-50 rounded-2xl border border-green-500/30 bg-black/85 text-white p-4 shadow-2xl"
    >
      <div class="font-bold mb-2 text-green-400">
        Trial completed
      </div>
      <div class="text-sm">
        Temps : <b>{{ formatMs(displayElapsed) }}</b>
      </div>
      <div class="mt-3 flex gap-2">
        <UButton
          color="success"
          variant="solid"
          @click="newRun"
        >
          New run
        </UButton>
      </div>
    </div>
  </div>
</template>
