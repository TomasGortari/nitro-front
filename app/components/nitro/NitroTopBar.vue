<script setup lang="ts">
const props = defineProps<{
  spot: string
  stackDepth: number
  potTotalBb: number | null
}>()

function formatBb(bb: number): string {
  const s = Number.isInteger(bb) ? String(bb) : bb.toFixed(1).replace('.', ',')
  return `${s} BB`
}
</script>

<template>
  <div class="topbar">
    <div class="topbar__left">
      <div class="pill">x2</div>
      <div class="pill">{{ stackDepth }} BB</div>
    </div>

    <div class="topbar__center">
      <div class="plus">+</div>
    </div>

    <div class="topbar__right">
      <div class="small">{{ spot }}</div>
      <div class="small" v-if="potTotalBb != null">Pot total {{ formatBb(potTotalBb) }}</div>
    </div>
  </div>
</template>

<style scoped>
.topbar{
  position:absolute;
  left:0; right:0; top:0;
  z-index: 20;
  height: 64px;
  display:grid;
  grid-template-columns: 1fr 1fr 1fr;
  align-items:center;
  padding: 10px 10px;
  color:#fff;
  pointer-events:none;
}
.topbar__left{
  display:flex;
  gap: 8px;
}
.pill{
  pointer-events:none;
  background: rgba(0,0,0,.55);
  border: 1px solid rgba(255,255,255,.15);
  padding: 4px 8px;
  border-radius: 8px;
  font-weight: 900;
  font-size: 12px;
}
.topbar__center{
  display:grid;
  place-items:center;
}
.plus{
  width: 52px;
  height: 32px;
  border-radius: 14px;
  background: rgba(0,0,0,.45);
  border: 1px solid rgba(255,255,255,.18);
  display:grid;
  place-items:center;
  font-size: 22px;
  font-weight: 900;
}
.topbar__right{
  justify-self:end;
  text-align:right;
  opacity:.95;
}
.small{
  font-size: 11px;
  font-weight: 700;
  text-shadow: 0 2px 6px rgba(0,0,0,.55);
}
</style>