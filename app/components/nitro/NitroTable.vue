<script setup lang="ts">
import NitroActionBar from '../poker/NitroActionBar.vue'
import NitroRaisePanel from '../poker/NitroRaisePanel.vue'
import type { ActionKey } from '../../domain/poker/action-keys'
import { formatBbFr } from '../../domain/poker/format'

const props = defineProps<{
  situationId: string

  spot: 'SB_Open' | 'SB_Open_Call' | 'SB_Open_R2' | 'SB_Open_RAI'
  stackDepth: number
  available: ActionKey[]

  raisePanelOpen: boolean
  selectedRaiseBb: number | null
  raise: (key: `RAISE_${string}`) => void
  heroName: string
  heroStackBb: number
  heroHand: string // ex: "A5s", "KTo", "22"

  villainName: string
  villainStackBb: number
  villainHasCards: boolean

  potTotalBb: number | null
  callAmountBb: number | null
}>()
const dealer = computed(() => props.spot === 'SB_Open' ? ({ top: 70, left: 40 }) : ({ top: 35, left: 60 }))
const heroBBValue = computed(() => props.spot === 'SB_Open' ? 0.5 : 1)
const checkVilainBetValue = (spot: 'SB_Open' | 'SB_Open_Call' | 'SB_Open_R2' | 'SB_Open_RAI') => {
  switch (spot) {
    case 'SB_Open' :
    case 'SB_Open_Call':
      return 1
    case 'SB_Open_R2':
      return 2
    case 'SB_Open_RAI':
      return props.stackDepth
  }
}
const vilainBetValue = computed(() => props.spot === 'SB_Open' ? 1 : checkVilainBetValue(props.spot))
const emit = defineEmits<{
  (e: 'closeRaisePanel'): void
  (e: 'toggleRaisePanel'): void
  (e: 'selectRaiseBb', bb: number): void
  (e: 'allin'): void

  (e: 'fold'): void
  (e: 'call'): void
  (e: 'check'): void
  (e: 'raise'): void
}>()
console.log('POT: ', props.potTotalBb)
/**
 * Cartes via sprite (cards_display.png)
 * Layout attendu (d'après ton image):
 * - 4 lignes: clubs, hearts, spades, diamonds
 * - colonnes: 10 9 8 7 6 5 4 3 2 A K Q J (13 colonnes)
 */
type Suit = 'c' | 'h' | 's' | 'd'
type Rank = 'A' | 'K' | 'Q' | 'J' | 'T' | '9' | '8' | '7' | '6' | '5' | '4' | '3' | '2'

function hashStringToInt(s: string): number {
  // petit hash déterministe
  let h = 2166136261
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}
function pick<T>(arr: T[], seed: number): T {
  return arr[seed % arr.length]
}

function parseHand(hand: string): { r1: Rank, r2: Rank, suited: boolean, off: boolean, pair: boolean } | null {
  // ex: A5s, KTo, 22
  const h = (hand || '').trim()
  if (!h) return null
  if (h.length === 2) {
    // pair "22"
    const r = h[0] as Rank
    return { r1: r, r2: r, suited: false, off: false, pair: true }
  }
  if (h.length === 3) {
    const r1 = h[0] as Rank
    const r2 = h[1] as Rank
    const t = h[2]
    if (t !== 's' && t !== 'o') return null
    return { r1, r2, suited: t === 's', off: t === 'o', pair: r1 === r2 }
  }
  return null
}

const suits: Suit[] = ['c', 'h', 's', 'd']

function pickSuitsForHand(hand: string, seedBase: number): { s1: Suit, s2: Suit } {
  const p = parseHand(hand)
  const seed = seedBase

  // fallback
  if (!p) {
    const s1 = pick(suits, seed)
    const s2 = pick(suits, seed + 1)
    return { s1, s2 }
  }

  if (p.pair) {
    // deux suits différents
    const s1 = pick(suits, seed)
    const rest = suits.filter(x => x !== s1)
    const s2 = pick(rest, seed + 7)
    return { s1, s2 }
  }

  if (p.suited) {
    const s = pick(suits, seed)
    return { s1: s, s2: s }
  }

  // offsuit: suits différents
  const s1 = pick(suits, seed)
  const rest = suits.filter(x => x !== s1)
  const s2 = pick(rest, seed + 7)
  return { s1, s2 }
}

function rankColIndex(r: Rank): number {
  // colonnes dans ton sprite: 10 9 8 7 6 5 4 3 2 A K Q J
  const cols: Rank[] = ['T', '9', '8', '7', '6', '5', '4', '3', '2', 'A', 'K', 'Q', 'J']
  return Math.max(0, cols.indexOf(r)) + 1
}
function suitRowIndex(s: Suit): number {
  // rows: clubs, hearts, spades, diamonds
  if (s === 'c') return 0
  if (s === 'h') return 1
  if (s === 's') return 2
  return 3
}

const heroCards = computed(() => {
  const p = parseHand(props.heroHand)
  if (!p) return null
  const seed = hashStringToInt(`${props.situationId}:${props.heroHand}`)
  const { s1, s2 } = pickSuitsForHand(props.heroHand, seed)
  return {
    c1: { r: p.r1, s: s1 },
    c2: { r: p.r2, s: s2 }
  }
})

const showCheckMiddle = computed(() => props.available.includes('CHECK'))
const topStackLabel = computed(() => `${formatBbFr(props.stackDepth)} BB`)
const potTotal = computed(() => vilainBetValue.value + heroBBValue.value)
</script>

<template>
  <div class="nitro-root">
    <!-- BG -->
    <img
      class="nitro-bg"
      src="/nitro-bg.jpg"
      alt=""
    >
    <img
      class="nitro-tapis"
      src="/tapis.png"
      alt=""
    >
    <img
      class="nitro-contour"
      src="/contour.png"
      alt=""
    >

    <!-- TOP HUD -->
    <div class="nitro-top flex justify-between">
      <div class="nitro-pill">
        {{ topStackLabel }}
      </div>

      <div class="nitro-top-right">
        <div class="nitro-top-right__spot">
          {{ spot }}
        </div>
      </div>
    </div>

    <!-- v-if="potTotalBb != null" -->
    <!-- POT / CENTER INFO -->
    <div class="nitro-center">
      <div
        class="nitro-pot"
      >
        <div class="nitro-pot__label">
          Pot total
        </div>
        <div class="nitro-pot__value">
          {{ potTotal }} BB
        </div>
      </div>
    </div>

    <!-- VILLAIN SEAT (droite comme tes screens) -->
    <div class="seat seat--villain flex w-35 flex-col items-center justify-center">
      <div
        v-if="villainHasCards"
        class="cards cards--villain max-h-[50px]  overflow-hidden   flex  pl-[15%] "
      >
        <img
          class="card-back object-contain  "
          src="/card_verso.png"
          alt=""
        >
        <img
          class="card-back ml-[-30%] object-contain  "
          src="/card_verso.png"
          alt=""
        >
      </div>

      <div class="tag bg-linear-to-r from-transparent  from-3% via-black to-97% to-transparent flex flex-col justify-center mt-[-20px] w-full items-center gap-0 ">
        <div class="tag__name">
          {{ villainName }}
        </div>
        <div
          v-if="villainStackBb - vilainBetValue > 0"
          class="tag__stack mt-[-6px]"
        >
          {{ formatBbFr(villainStackBb - vilainBetValue) }} BB
        </div>
        <div
          v-if="villainStackBb - vilainBetValue === 0"
          class=" !text-red-500 tag__stack mt-[-6px]"
        >
          ALL IN
        </div>
      </div>
    </div>
    <p
      class="absolute shadow-xl  drop-shadow-[0_3px_3px_rgba(0,0,0,0.8)] text-lg font-bold text-[#f2C14F] z-20 not-last: -translate-x-1/2 -translate-y-1/2 z-[14] w-[22px] h-[22px]"
      :style="{

        top: `41%`,
        left: `67%`
      }"
    >
      {{ Intl.NumberFormat('fr-FR').format(vilainBetValue) }}
    </p>

    <!-- DEALER -->
    <div
      class="absolute -translate-x-1/2 -translate-y-1/2 z-[14] w-[22px] h-[22px]"
      :style="{
        top: `${dealer.top}%`,
        left: `${dealer.left}%`
      }"
    >
      <img
        class="dealer__chip"
        src="/dealer.png"
        alt=""
      >
      <div class="dealer__label">
        D
      </div>
    </div>
    <p
      class="absolute  text-lg font-bold text-[#f2C14F] z-20 not-last: -translate-x-1/2 -translate-y-1/2 z-[14] w-[22px] h-[22px]"
      :style="{

        top: `69%`,
        left: `47%`
      }"
    >
      {{ Intl.NumberFormat('fr-FR').format(heroBBValue) }}
    </p>
    <!-- HERO SEAT (bas-gauche) -->
    <div class="seat seat--hero relative flex w-35 flex-col items-center justify-center">
      <div class="cards   cards--hero max-h-1/2">
        <!-- Cartes hero via sprite -->
        <div
          v-if="heroCards"
          class="sprite-row relative ml-6 mb-4 "
        >
          <div class="h-15 mb-5 z-0 right-6 overflow-hidden absolute">
            <div
              class="card-sprite "
              :style="{
                '--col': rankColIndex(heroCards.c1.r),
                '--row': suitRowIndex(heroCards.c1.s)
              }"
            />
          </div>
          <div class="h-15 overflow-hidden relative">
            <div
              class="card-sprite  "
              :style="{
                '--col': rankColIndex(heroCards.c2.r),
                '--row': suitRowIndex(heroCards.c2.s)
              }"
            />
          </div>
        </div>
      </div>
      <div class="bg-linear-to-r from-transparent relative z-20  from-3% via-white/50 to-97% to-transparent flex flex-col justify-center mt-[-20px] w-full items-center gap-0">
        <div class="hero-name shadow-2xl text-shadow-[100_100px_100px_rgb(0_0_0_/1)]  ">
          {{ heroName }}
        </div>
        <div class="hero-stack mt-[-6px] text-shadow-2xl   ">
          {{ formatBbFr(heroStackBb - heroBBValue) }} BB
        </div>
      </div>
    </div>

    <!-- RIGHT PANEL (raise presets + slider) -->
    <NitroRaisePanel
      :open="raisePanelOpen"
      :spot="spot"
      :available="available"
      :stack-depth="stackDepth"
      :selected-raise-bb="selectedRaiseBb"
      :raise="raise"
      @close="emit('closeRaisePanel')"
      @select-raise-bb="(bb) => raise(`RAISE_${bb}`)"
      @allin="emit('allin')"
    />

    <!-- BOTTOM BAR -->
    <NitroActionBar
      :available="available"
      :selected-raise-bb="vilainBetValue === 1 ? 2 : vilainBetValue + (vilainBetValue - heroBBValue)"
      :call-amount-bb="vilainBetValue - heroBBValue"
      :is-shoving="villainStackBb - vilainBetValue === 0"
      :pot="potTotal"
      :hero-bet="heroBBValue"
      :stack-depth="stackDepth"
      :raise="raise"
      @fold="emit('fold')"
      @call="emit('call')"
      @check="emit('check')"
      @allin="emit('allin')"
      @toggle-raise-panel="emit('toggleRaisePanel')"
    />

    <!-- Un petit “hint” discret pour check middle (optionnel) -->
    <div
      v-if="showCheckMiddle"
      class="hint-check"
    >
      CHECK spot
    </div>
  </div>
</template>

<style scoped>
/* =========================
   THEME (variables)
   ========================= */
.nitro-root{
  --nitro-bar-bg: rgba(0,0,0,.55);
  --nitro-btn-text: #fff;
  --nitro-btn-muted: rgba(255,255,255,.65);
  --nitro-shadow: 0 10px 18px rgba(0,0,0,.35);

  --nitro-fold-bg: #b51212;
  --nitro-main-bg: #b51212;
  --nitro-raise-bg: #b51212;

  --nitro-panel-bg: rgba(20,20,22,.78);
  --nitro-card-bg: rgba(30,30,34,.92);
  --nitro-card-border: rgba(255,255,255,.10);

  position:relative;
  width:100%;
  height:100dvh;
  overflow:hidden;
  background:#000;
}

/* =========================
   LAYERS
   ========================= */
.nitro-bg{
  position:absolute;
  inset:0;
  width:100%;
  height:100%;
  object-fit:cover;
  transform: scale(1.08);
  filter: saturate(1.05) contrast(1.02);
  z-index:0;
}
.nitro-tapis{
  position:absolute;
  inset:0;
  width:100%;
  height:100%;
  object-fit:contain;
  z-index:1;
  pointer-events:none;
}
.nitro-contour{
  position:absolute;
  inset:0;
  width:100%;
  height:100%;
  object-fit:contain;
  z-index:2;
  pointer-events:none;
}

/* =========================
   TOP HUD
   ========================= */
.nitro-top{
  position:absolute;
  left:12px;
  right:12px;
  top:12px;
  z-index:10;
  display:flex;
  align-items:center;
  gap:10px;
}
.nitro-pill{
  height:26px;
  padding:0 10px;
  border-radius:12px;
  background: rgba(0,0,0,.45);
  color:#fff;
  font-weight:800;
  font-size:12px;
  display:flex;
  align-items:center;
  letter-spacing:.3px;
}
.nitro-top-plus{
  margin-left:auto;
  width:54px;
  height:34px;
  border-radius:18px;
  border:1px solid rgba(255,255,255,.10);
  background: rgba(0,0,0,.35);
  color:#fff;
  font-size:22px;
  font-weight:900;
  box-shadow: var(--nitro-shadow);
}
.nitro-top-right{
  margin-left:8px;
  display:flex;
  align-items:center;
}
.nitro-top-right__spot{
  color: rgba(255,255,255,.75);
  font-weight:800;
  font-size:12px;
  text-shadow: 0 2px 10px rgba(0,0,0,.35);
}

/* =========================
   CENTER POT
   ========================= */
.nitro-center{
  position:absolute;
  left:0;
  right:0;
  top:45%;
  z-index:8;
  z-index: 1000;
  display:flex;
  justify-content:center;
}
.nitro-pot{
  text-align:center;
  color:#fff;
  text-shadow: 0 2px 14px rgba(0,0,0,.55);
}
.nitro-pot__label{
  font-weight:800;
  font-size:16px;
  opacity:.95;
}
.nitro-pot__value{
  font-weight:900;
  font-size:20px;
  letter-spacing:.5px;
}

/* =========================
   SEATS
   ========================= */
.seat{
  position:absolute;
  z-index:12;
  color:#fff;
  text-shadow: 0 2px 10px rgba(0,0,0,.55);
}

/* villain: droite milieu-haut comme screenshot */
.seat--villain{
  right:22px;
  top:28%;
  display:flex;
  align-items:flex-end;
  gap:10px;

}

/* hero: bas-gauche */
.seat--hero{
  left:22px;
  bottom:110px; /* laisse la place à la barre d'actions */
}

/* =========================
   CARDS
   ========================= */
.cards{
position: 'relative';
  align-items:center;
}
.sprite-row{
  display:flex;
  gap:0px;

}
.card-sprite{
  width:60px;
  height:100px;

  border-radius:6px;
  box-shadow: 0 8px 12px rgba(0,0,0,.35);
  background-image: url('/cards_display.png');
  /* background-repeat: no-repeat; */
  /* object-position: 0px 0px; */
  /* IMPORTANT: adapte si ton sprite est en 13 colonnes x 4 lignes */
  /* On fait un “cover” logique via background-size */
  background-size: 1400% 400%;

/* col=0..12, row=0..3 */
background-position:
  calc(var(--col) * (100% / 13))
  calc(var(--row) * (100% / 3));
}

/* villain backs */

.card-back{
  width:52px;
  height:80px;
  object-position: 0px 15px;
  border-radius:6px;
  box-shadow: 0 8px 12px rgba(0,0,0,.35);
}

/* =========================
   NAME / STACK
   ========================= */
.tag{
  /* background: rgba(0,0,0,.50); */
  /* border:0px solid rgba(255,255,255,.10); */
  padding:0px 2px;
  border-radius:10px;
}
.tag__name{
  font-weight:700;
  font-size:14px;

}
.tag__stack{

  font-weight:900;
  font-size:18px;
  color: #f2c14f; /* jaune-ish stack */
  letter-spacing:.2px;
}

.hero-name{
  font-weight:700;
  font-size:16px;
}
.hero-stack{
  font-weight:900;
  font-size:18px;
  color: #f2c14f;

}

/* =========================
   DEALER
   ========================= */
.dealer{
  position:absolute;

  transform: translate(-50%, -50%);
  z-index:14;
  width:22px;
  height:22px;
}
.dealer__chip{
  width:22px;
  height:22px;
  display:block;
}
.dealer__label{
  position:absolute;
  inset:0;
  display:flex;
  align-items:center;
  justify-content:center;
  font-weight:900;
  font-size:11px;
  color:#111;
}

/* =========================
   small hint
   ========================= */
.hint-check{
  position:absolute;
  left:50%;
  bottom:92px;
  transform:translateX(-50%);
  z-index:10;
  font-size:12px;
  font-weight:800;
  opacity:.45;
  color:#fff;
}
</style>
