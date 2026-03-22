<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { ActionKey } from '../../domain/poker/action-keys'
import { formatBbFr } from '../../domain/poker/format'
import { raiseKeyFromBb } from '../../domain/poker/action-keys'

const props = defineProps<{
  available: ActionKey[]
  selectedRaiseBb: number
  callAmountBb: number
  isShoving: boolean
  pot: number
  heroBet: number
  stackDepth: number
  raise: (key: `RAISE_${string}`) => void
}>()

const emit = defineEmits<{
  (e: 'fold'): void
  (e: 'call'): void
  (e: 'check'): void
  (e: 'raise'): void
  (e: 'allin'): void
  (e: 'toggleRaisePanel'): void
}>()

const sliderValueExtra = ref(0)
const allInBetSelected = ref(false)

const minRaiseTo = computed(() => props.heroBet + props.callAmountBb)
const currentRaiseTo = computed(() => {
  const raw = minRaiseTo.value + sliderValueExtra.value
  return Math.min(props.stackDepth, Math.max(minRaiseTo.value, raw))
})

watch(
  () => [props.heroBet, props.callAmountBb, props.stackDepth, props.selectedRaiseBb],
  () => {
    allInBetSelected.value = false
    const incoming = props.selectedRaiseBb ?? minRaiseTo.value
    sliderValueExtra.value = Math.max(0, incoming - minRaiseTo.value)
  },
  { immediate: true }
)

watch(sliderValueExtra, () => {
  allInBetSelected.value = false
})

function sendRaiseTo(bb: number) {
  props.raise(raiseKeyFromBb(bb))
}

function stepUp() {
  if (currentRaiseTo.value < props.stackDepth) {
    sliderValueExtra.value = Math.min(
      sliderValueExtra.value + 0.5,
      props.stackDepth - minRaiseTo.value
    )
  }
}

function stepDown() {
  if (sliderValueExtra.value > 0) {
    sliderValueExtra.value = Math.max(0, sliderValueExtra.value - 0.5)
  }
}

const potPreset = computed(() => {
  const x3 = minRaiseTo.value * 3
  return x3 > props.pot ? x3 : props.pot
})

const x3Preset = computed(() => minRaiseTo.value * 3)
const x25Preset = computed(() => minRaiseTo.value * 2.5)
</script>

<template>
  <div class="nitro-bar nitro-safe-bottom relative">
    <div class="flex flex-col absolute z-20 bottom-14 right-40">
      <UButton
        color="neutral"
        label="+"
        size="xs"
        class="text-2xl px-2"
        block
        @click="stepUp"
      />
      <USlider
        color="neutral"
        orientation="vertical"
        :model-value="currentRaiseTo"
        :min="minRaiseTo"
        :max="stackDepth"
        class="h-30"
      />
      <UButton
        color="neutral"
        label="-"
        size="xs"
        class="text-2xl px-2"
        block
        @click="stepDown"
      />
    </div>

    <button
      class="nitro-btn nitro-btn--fold"
      @click="emit('fold')"
    >
      FOLD
    </button>

    <button
      v-if="callAmountBb === 0"
      class="nitro-btn nitro-btn--main"
      @click="emit('check')"
    >
      CHECK
    </button>

    <button
      v-else
      class="nitro-btn nitro-btn--main"
      @click="isShoving ? emit('allin') : emit('call')"
    >
      <div class="nitro-btn__top">
        <span>{{ formatBbFr(callAmountBb) }} BB</span>
      </div>
      <div class="nitro-btn__bottom">
        CALL
      </div>
    </button>

    <div
      v-if="!isShoving"
      class="absolute bottom-[42px] flex flex-col w-1/3 right-0"
    >
      <button
        class="nitro-btn bg-black/80 nitro-btn--raisedark"
        @click="allInBetSelected = true"
      >
        <div class="nitro-btn__top">
          ALL-IN
        </div>
      </button>

      <button
        class="nitro-btn bg-black/80 nitro-btn--raisedark"
        @click="sendRaiseTo(potPreset)"
      >
        <div class="nitro-btn__top">
          <span>{{ formatBbFr(potPreset) }} BB</span>
        </div>
        <div class="nitro-btn__bottom">
          POT
        </div>
      </button>

      <button
        class="nitro-btn bg-black/80 nitro-btn--raisedark"
        @click="sendRaiseTo(x3Preset)"
      >
        <div class="nitro-btn__top">
          <span>{{ formatBbFr(x3Preset) }} BB</span>
        </div>
        <div class="nitro-btn__bottom">
          X3
        </div>
      </button>

      <button
        class="nitro-btn bg-black/80 nitro-btn--raisedark"
        @click="sendRaiseTo(x25Preset)"
        @click.right.prevent="emit('toggleRaisePanel')"
      >
        <div class="nitro-btn__top">
          <span>{{ formatBbFr(x25Preset) }} BB</span>
        </div>
        <div class="nitro-btn__bottom">
          X2.5
        </div>
      </button>
    </div>

    <button
      v-if="!isShoving && !allInBetSelected"
      class="nitro-btn nitro-btn--raise"
      @click="sendRaiseTo(currentRaiseTo)"
      @click.right.prevent="emit('toggleRaisePanel')"
    >
      <div class="nitro-btn__top">
        <span>{{ formatBbFr(currentRaiseTo) }} BB</span>
      </div>
      <div class="nitro-btn__bottom">
        RAISE TO
      </div>
    </button>

    <button
      v-if="allInBetSelected"
      class="nitro-btn nitro-btn--raise"
      @click="emit('allin')"
    >
      <div class="nitro-btn__top">
        ALL IN
      </div>
    </button>
  </div>
</template>

<style scoped>
.nitro-bar{
  position:absolute; left:0; right:0; bottom:0;
  z-index:25;
  background: var(--nitro-bar-bg);
  display:grid;
  grid-template-columns: 1fr 1fr 1fr;
  gap: 2px;
  padding: 2px;
  border-top: 1px solid rgba(255,255,255,.08);
  max-height: 42px;
}
.nitro-btn{
  border:2px;
  padding-top: 1px;
  padding-bottom: 1px;
  border-radius:4px;
  color: var(--nitro-btn-text);
  height: 40px;
  display:grid;
  align-content:center;
  justify-items:center;
  gap: 2px;
  box-shadow: var(--nitro-shadow);
  font-weight: 800;
}
.nitro-btn:disabled{ opacity:.45; }
.nitro-btn__top{ font-size: 15px; line-height: 12px; }
.nitro-btn__bottom{ font-size: 9px; opacity:.95; letter-spacing:0.1px; }

.nitro-btn--fold{ background: var(--nitro-fold-bg); font-size: 15px; }
.nitro-btn--main{ background: var(--nitro-main-bg); font-size: 15px;}
.nitro-btn--raise{ background: var(--nitro-raise-bg); font-size: 15px; }
.nitro-btn--raisedark{ background: rgba(0,0,0,.8); font-size: 15px; }
</style>
