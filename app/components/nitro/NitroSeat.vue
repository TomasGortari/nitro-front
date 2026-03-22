<script setup lang="ts">
import CardSprite from './CardSprite.vue'
import type { Suit, Rank } from '../../domain/poker/hand-sprite'
import { parseHandCode, pickSuitsForHand } from '../../domain/poker/hand-sprite'

const props = defineProps<{
  name: string
  stackBb: number
  hand: string | null
  showBack: boolean
  situationId: string // pour suits deterministes
}>()

function fmt(bb: number): string {
  const s = Number.isInteger(bb) ? String(bb) : bb.toFixed(1).replace('.', ',')
  return `${s} BB`
}

const parsed = computed(() => (props.hand ? parseHandCode(props.hand) : null))

const ranks = computed<[Rank, Rank] | null>(() => {
  if (!parsed.value) return null
  return [parsed.value.r1, parsed.value.r2]
})

const suits = computed<[Suit, Suit]>(() => {
  if (!props.hand) return ['C', 'C']
  return pickSuitsForHand(props.hand, props.situationId)
})
</script>

<template>
  <div class="seat">
    <!-- Cards -->
    <div class="cards">
      <template v-if="showBack">
        <img
          class="back"
          src="/card_verso.png"
          alt=""
        >
        <img
          class="back back--over"
          src="/card_verso.png"
          alt=""
        >
      </template>

      <template v-else-if="ranks">
        <div class="sprite">
          <CardSprite
            :rank="ranks[0]"
            :suit="suits[0]"
            :scale="0.33"
          />
        </div>
        <div class="sprite sprite--over">
          <CardSprite
            :rank="ranks[1]"
            :suit="suits[1]"
            :scale="0.33"
          />
        </div>
      </template>
    </div>

    <!-- Name + stack -->
    <div class="plate">
      <div class="name">
        {{ name }}
      </div>
      <div class="stack">
        {{ fmt(stackBb) }}
      </div>
    </div>
  </div>
</template>

<style scoped>
.seat{ color:#fff; }

.cards{
  position: relative;
  height: 56px;
  margin-bottom: 6px;
}

.back{
  width: 40px;
  height: 56px;
  border-radius: 8px;
  box-shadow: 0 10px 22px rgba(0,0,0,.35);
}
.back--over{
  position:absolute;
  left: 18px;
  top: 0;
}

.sprite{
  position:absolute;
  left:0;
  top:0;
}
.sprite--over{
  left: 18px;
}

.plate{
  display:inline-block;
  padding: 8px 10px;
  border-radius: 12px;
  background: rgba(0,0,0,.38);
  border: 1px solid rgba(255,255,255,.12);
  backdrop-filter: blur(6px);
  box-shadow: 0 10px 22px rgba(0,0,0,.28);
  text-shadow: 0 2px 8px rgba(0,0,0,.65);
}

.name{
  font-weight: 800;
  font-size: 14px;
  line-height: 14px;
}

.stack{
  margin-top: 4px;
  font-weight: 900;
  font-size: 18px;
  line-height: 18px;
  color: #ffcc4d;
}
</style>
