<script setup lang="ts">
import { formatBbFr } from '../../domain/poker/format'

const props = defineProps<{
  potTo: number | null
  x3: number | null
  x2_5: number | null
}>()

const emit = defineEmits<{
  (e: 'pick', bb: number): void
}>()

function pick(v: number | null) {
  if (v == null) return
  emit('pick', v)
}
</script>

<template>
  <div class="qb">
    <button class="qb__btn" @click="pick(potTo)">
      <div class="qb__bb">{{ potTo != null ? formatBbFr(potTo) : '—' }} BB</div>
      <div class="qb__sub">POT</div>
    </button>

    <button class="qb__btn" @click="pick(x3)">
      <div class="qb__bb">{{ x3 != null ? formatBbFr(x3) : '—' }} BB</div>
      <div class="qb__sub">x3</div>
    </button>

    <button class="qb__btn" @click="pick(x2_5)">
      <div class="qb__bb">{{ x2_5 != null ? formatBbFr(x2_5) : '—' }} BB</div>
      <div class="qb__sub">x2.5</div>
    </button>
  </div>
</template>

<style scoped>
.qb{
  display:grid;
  gap: 8px;
}
.qb__btn{
  width: 170px;
  text-align:left;
  padding: 10px 12px;
  border-radius: 12px;
  background: rgba(25,25,25,.62);
  border: 1px solid rgba(255,255,255,.10);
  color:#fff;
  box-shadow: 0 10px 22px rgba(0,0,0,.25);
}
.qb__bb{
  font-weight: 900;
  font-size: 16px;
  line-height: 16px;
}
.qb__sub{
  margin-top: 4px;
  font-size: 11px;
  opacity: .85;
  letter-spacing: .2px;
}
</style>