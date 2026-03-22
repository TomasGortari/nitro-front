<script setup lang="ts">
import type { Suit, Rank } from '../../domain/poker/hand-sprite'
import { rankToWinaIndex } from '../../domain/poker/hand-sprite'

const props = defineProps<{
  rank: Rank
  suit: Suit
  scale?: number
}>()

const TILE_W = 103
const TILE_H = 154
const COL_LOGO = 1 // col 0 = logo, col 1..13 = ranks

const rowIndex = computed(() => {
  // clubs, hearts, spades, diamonds
  if (props.suit === 'C') return 0
  if (props.suit === 'H') return 1
  if (props.suit === 'S') return 2
  return 3
})

const colIndex = computed(() => COL_LOGO + rankToWinaIndex(props.rank))

const bgX = computed(() => -(colIndex.value * TILE_W))
const bgY = computed(() => -(rowIndex.value * TILE_H))

const scale = computed(() => props.scale ?? 1)
</script>

<template>
  <div
    class="card"
    :style="{
      width: `${TILE_W}px`,
      height: `${TILE_H}px`,
      backgroundImage: 'url(/cards_display.png)',
      backgroundRepeat: 'no-repeat',
      backgroundPosition: `${bgX}px ${bgY}px`,
      backgroundSize: `${TILE_W * 14}px ${TILE_H * 4}px`,
      transform: `scale(${scale})`,
      transformOrigin: 'top left'
    }"
  />
</template>

<style scoped>
.card{
  border-radius: 10px;
  box-shadow: 0 10px 22px rgba(0,0,0,.35);
}
</style>
