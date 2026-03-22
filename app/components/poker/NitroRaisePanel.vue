<script setup lang="ts">
import type { ActionKey } from '../../domain/poker/action-keys'
import { formatBbFr } from '../../domain/poker/format'
import { computeNitroPresetsBb } from '../../domain/poker/nitro-presets'
import { buildSliderValues } from '../../domain/poker/nitro-slider'
import { isRaiseKey, raiseToBbFromKey } from '../../domain/poker/action-keys'

const props = defineProps<{
  open: boolean
  spot: string
  available: ActionKey[]
  stackDepth: number
  selectedRaiseBb: number | null
}>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'selectRaiseBb', bb: number): void
  (e: 'allin'): void
}>()

const hasAllIn = computed(() => props.available.includes('ALLIN'))

const slider = computed(() => buildSliderValues({
  available: props.available,
  stackDepth: props.stackDepth,
  hasAllIn: hasAllIn.value
}))

const presets = computed(() => computeNitroPresetsBb({ spot: props.spot, step: slider.value.step }))

function select(bb: number | null) {
  if (bb == null) return
  emit('selectRaiseBb', bb)
}

const sliderIndex = computed({
  get() {
    if (props.selectedRaiseBb == null) return 0
    const i = slider.value.values.findIndex(x => Math.abs(x - props.selectedRaiseBb!) < 1e-9)
    return i >= 0 ? i : 0
  },
  set(i: number) {
    const bb = slider.value.values[i]
    if (bb != null) emit('selectRaiseBb', bb)
  }
})
</script>

<template>
  <div
    v-if="open"
    class="nitro-panel"
  >
    <div class="nitro-panel__inner">
      <button
        class="nitro-panel__close"
        @click="emit('close')"
      >
        ▾
      </button>

      <button
        v-if="hasAllIn"
        class="nitro-chip nitro-chip--big"
        @click="emit('allin')"
      >
        ALL-IN
      </button>

      <button
        class="nitro-chip"
        @click="select(presets.potTo)"
      >
        <div class="nitro-chip__top">
          {{ presets.potTo != null ? formatBbFr(presets.potTo) : '—' }} BB
        </div>
        <div class="nitro-chip__sub">
          POT
        </div>
      </button>

      <button
        class="nitro-chip"
        @click="select(presets.x3)"
      >
        <div class="nitro-chip__top">
          {{ presets.x3 != null ? formatBbFr(presets.x3) : '—' }} BB
        </div>
        <div class="nitro-chip__sub">
          x3
        </div>
      </button>

      <button
        class="nitro-chip"
        @click="select(presets.x2_5)"
      >
        <div class="nitro-chip__top">
          {{ presets.x2_5 != null ? formatBbFr(presets.x2_5) : '—' }} BB
        </div>
        <div class="nitro-chip__sub">
          x2.5
        </div>
      </button>

      <div
        v-if="slider.values.length"
        class="nitro-slider"
      >
        <button
          class="nitro-slider__btn"
          @click="sliderIndex = Math.min(sliderIndex + 1, slider.values.length - 1)"
        >
          +
        </button>
        <input
          v-model.number="sliderIndex"
          class="nitro-slider__range"
          type="range"
          :min="0"
          :max="Math.max(0, slider.values.length - 1)"
        >
        <button
          class="nitro-slider__btn"
          @click="sliderIndex = Math.max(sliderIndex - 1, 0)"
        >
          −
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.nitro-panel{ position:absolute; right:12px; bottom: calc(92px + env(safe-area-inset-bottom)); width: 190px; z-index:30; }
.nitro-panel__close{ width:100%; background:transparent; color: var(--nitro-btn-muted); border:0; font-size:18px; padding:4px 0 10px; }

.nitro-chip{ width:100%; background: var(--nitro-card-bg); border:1px solid var(--nitro-card-border); color: var(--nitro-btn-text);
  border-radius:12px; padding:10px; margin-bottom:8px; text-align:left; }
.nitro-chip--big{ text-align:center; font-weight:700; padding:12px 10px; }
.nitro-chip__top{ font-weight:800; font-size:16px; line-height:18px; }
.nitro-chip__sub{ margin-top:2px; font-size:11px; color: var(--nitro-btn-muted); letter-spacing:.2px; }

.nitro-slider{ margin-top:6px; display:grid; grid-template-columns:36px 1fr 36px; align-items:center; gap:8px; }
.nitro-slider__btn{ height:44px; border-radius:10px; border:1px solid var(--nitro-card-border); background: var(--nitro-card-bg); color: var(--nitro-btn-text); font-size:20px; }
.nitro-slider__range{ width:100%; }
</style>
