<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { showToast } from 'vant'
import { ArrowLeft, ArrowRight, Check, Star, Volume2 } from 'lucide-vue-next'
import { currentGroup, markKnown, nextGroup, passWord, toggleFavorite } from '../api/app'
import { resolveAssetUrl } from '../api/http'
import PhoneticText from '../components/PhoneticText.vue'

const route = useRoute()
const router = useRouter()
const bookId = Number(route.params.bookId)
const bookName = (route.query.name as string) || '词书'

const group = ref<any>(null)
const cards = ref<any[]>([])
const loading = ref(true)
const nextArmed = ref(false)
const showExit = ref(false)
const showAllSenses = ref(false)
const allSensesCard = ref<any>(null)
let nextTimer: number | undefined
let currentAudio: HTMLAudioElement | null = null
const preloaded = new Map<string, HTMLAudioElement>()

const allWordsHidden = computed(() => cards.value.length > 0 && cards.value.every((c) => c.wordHidden))
const allMeaningsHidden = computed(() => cards.value.length > 0 && cards.value.every((c) => c.meaningHidden))
const percent = computed(() => group.value ? Math.min(100, Math.round((group.value.groupNo / 443) * 100)) : 0)
const allSensesList = computed(() => {
  const card = allSensesCard.value
  if (!card) return []
  return (card.allSenses?.length ? card.allSenses : card.senses) || []
})

function senseCount(card: any) {
  return card.allSenses?.length || card.senses?.length || 0
}

function openAllSenses(card: any) {
  allSensesCard.value = card
  showAllSenses.value = true
}

function preload(words: any[]) {
  for (const word of words) {
    const url = resolveAssetUrl(word.audioUrl)
    if (!url || preloaded.has(url)) continue
    const audio = new Audio(url)
    audio.preload = 'auto'
    preloaded.set(url, audio)
  }
}

function playAudio(card: any) {
  const url = resolveAssetUrl(card.audioUrl)
  if (!url) return
  if (currentAudio) currentAudio.pause()
  currentAudio = new Audio(url)
  currentAudio.play().catch(() => {})
}

function decorate(word: any) {
  return {
    ...word,
    key: `${word.id}-${Date.now()}-${Math.random()}`,
    wordHidden: false,
    meaningHidden: false,
    favorite: false,
    flash: false
  }
}

async function load() {
  loading.value = true
  try {
    group.value = await currentGroup(bookId)
    cards.value = (group.value.words || []).map(decorate)
    preload(cards.value)
  } finally {
    loading.value = false
  }
}

async function mark(card: any, index: number) {
  const res = await markKnown(group.value.groupId, card.id)
  if (res) {
    replaceCard(index, res)
    showToast('已标熟，换了一个新词')
  } else {
    cards.value.splice(index, 1)
    showToast('本书已全部标熟')
  }
}

async function pass(card: any, index: number) {
  const res = await passWord(group.value.groupId, card.id)
  if (res) {
    replaceCard(index, res)
    showToast('已先过，本轮不再出现，下一轮还会见到')
  } else {
    cards.value.splice(index, 1)
    showToast('本轮没有可换的词')
  }
}

function replaceCard(index: number, word: any) {
  const fresh = decorate(word)
  fresh.flash = true
  cards.value[index] = fresh
  setTimeout(() => {
    if (cards.value[index]) cards.value[index].flash = false
  }, 550)
}

async function fav(card: any) {
  const on = await toggleFavorite(group.value.groupId, card.id)
  card.favorite = on
}

function toggleAllWords() {
  const hide = !allWordsHidden.value
  cards.value.forEach((c) => { c.wordHidden = hide })
}

function toggleAllMeanings() {
  const hide = !allMeaningsHidden.value
  cards.value.forEach((c) => { c.meaningHidden = hide })
}

async function handleNext() {
  if (!nextArmed.value) {
    nextArmed.value = true
    nextTimer = window.setTimeout(() => { nextArmed.value = false }, 3000)
    return
  }
  clearTimeout(nextTimer)
  nextArmed.value = false
  const res = await nextGroup(group.value.groupId)
  group.value = res
  cards.value = (res.words || []).map(decorate)
  preload(cards.value)
  if (!res.finished) showToast(`第 ${res.groupNo} 组`)
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

function confirmExit() {
  showExit.value = false
  router.replace('/shelf')
}

onMounted(load)
</script>

<template>
  <div class="page study">
    <header class="topbar">
      <button class="back" aria-label="返回书架" @click="showExit = true"><ArrowLeft :size="19" :stroke-width="1.8" /></button>
      <div class="title"><b>{{ bookName }}</b><span v-if="group">第 {{ group.groupNo }} 组 · 本组 {{ group.wordCount }} 词</span></div>
      <div class="meta">{{ group?.roundNo ? `第 ${group.roundNo} 轮` : '' }}</div>
    </header>
    <div class="progress-line"><i :style="{ width: percent + '%' }"></i></div>

    <div v-if="loading" class="card loading">正在取词…</div>

    <div v-else-if="group?.finished || !cards.length" class="card done">
      <div class="done-mark"><Check :size="24" :stroke-width="2" /></div>
      <h2 class="serif">这本书已经全部标熟了</h2>
      <p>去换一本，或者回主页看看。</p>
      <van-button type="primary" round @click="router.replace('/shelf')">回主页</van-button>
    </div>

    <main v-else class="grid">
      <article v-for="(card, index) in cards" :key="card.key" class="word-card" :class="{ flash: card.flash }">
        <div class="card-top">
          <span class="index">{{ String(index + 1).padStart(2, '0') }}</span>
          <div class="actions">
            <button @click.stop="mark(card, index)"><Check :size="13" :stroke-width="2" /> <span>标熟</span></button>
            <button @click.stop="pass(card, index)"><ArrowRight :size="13" :stroke-width="2" /> <span>先过</span></button>
            <button :class="{ on: card.favorite }" @click.stop="fav(card)"><Star :size="13" :stroke-width="1.8" :fill="card.favorite ? 'currentColor' : 'none'" /> <span>{{ card.favorite ? '已收藏' : '收藏' }}</span></button>
          </div>
        </div>
        <div class="word-zone" @click="card.wordHidden = !card.wordHidden">
          <template v-if="!card.wordHidden">
            <div class="word-line">
              <div class="word serif">{{ card.word }}</div>
              <button v-if="card.audioUrl" class="speaker" aria-label="播放读音" @click.stop="playAudio(card)">
                <Volume2 :size="17" :stroke-width="1.8" />
              </button>
            </div>
            <PhoneticText class="phonetic" :uk="card.phoneticUk" :us="card.phoneticUs" />
          </template>
          <div v-else class="hidden-slot">点击显示单词</div>
        </div>
        <div class="rule"></div>
        <div class="meaning-zone" @click="card.meaningHidden = !card.meaningHidden">
          <div v-if="!card.meaningHidden" class="senses">
            <div v-for="(s, si) in card.senses" :key="si" class="sense">
              <span class="pos">{{ s.pos }}</span><span class="def">{{ s.meaning }}</span>
            </div>
          </div>
          <button v-if="!card.meaningHidden" class="all-senses" @click.stop="openAllSenses(card)">
            全部释义 <span>{{ senseCount(card) }}</span>
          </button>
          <div v-else class="hidden-slot">点击显示释义 · {{ card.senses.length }} 个词性</div>
        </div>
      </article>
    </main>

    <footer v-if="cards.length" class="bottom">
      <div class="hide-actions">
        <button @click="toggleAllWords">{{ allWordsHidden ? '显示单词' : '隐藏单词' }}</button>
        <button @click="toggleAllMeanings">{{ allMeaningsHidden ? '显示释义' : '隐藏释义' }}</button>
      </div>
      <button class="next" :class="{ armed: nextArmed }" @click="handleNext">{{ nextArmed ? '再点一次进入下一组' : '下一组' }}</button>
    </footer>

    <van-popup v-model:show="showAllSenses" position="bottom" round class="all-senses-popup" :style="{ maxHeight: '78vh' }">
      <div v-if="allSensesCard" class="all-senses-panel">
        <div class="all-senses-head">
          <div>
            <div class="all-senses-word serif">{{ allSensesCard.word }}</div>
            <div class="all-senses-phonetic">
              <PhoneticText :uk="allSensesCard.phoneticUk" :us="allSensesCard.phoneticUs" />
            </div>
          </div>
          <button class="all-senses-close" aria-label="关闭全部释义" @click="showAllSenses = false">关闭</button>
        </div>
        <div class="all-senses-kicker">全部释义 · {{ allSensesList.length }}</div>
        <div class="all-senses-list">
          <div v-for="(s, si) in allSensesList" :key="si" class="all-senses-row">
            <span class="pos">{{ s.pos }}</span><span class="def">{{ s.meaning }}</span>
          </div>
          <div v-if="!allSensesList.length" class="all-senses-empty">暂无释义</div>
        </div>
      </div>
    </van-popup>

    <div v-if="showExit" class="overlay">
      <div class="modal">
        <div class="kicker">离开这一组</div>
        <h2 class="serif">现在回去吗？</h2>
        <p>这一组还没背完。已学过的词会保留，下次可以从当前组继续。</p>
        <div class="modal-actions">
          <button class="ghost" @click="showExit = false">继续背</button>
          <button class="danger" @click="confirmExit">回书架</button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.study { padding-bottom: 150px; }
.loading { color: var(--muted); font-size: 13px; }
.grid { display: grid; grid-template-columns: 1fr; gap: 14px; perspective: 1400px; }
.word-card {
  position: relative; background: var(--surface); border: 1px solid var(--line); border-radius: 14px;
  padding: 18px 20px 16px; transition: background .25s;
  box-shadow: 0 2px 0 var(--line), 0 14px 32px rgba(40, 34, 24, .08);
}
.word-card::before {
  content: ""; position: absolute; inset: 7px -5px -7px 7px; z-index: -1;
  border: 1px solid var(--line); border-radius: 14px; background: var(--surface-2);
  transform: rotate(.35deg); opacity: .8;
}
.word-card.flash { animation: flash .55s ease; }
@keyframes flash { 0% { background: var(--accent-soft); } 100% { background: var(--surface); } }
.card-top { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 6px; }
.index { font-size: 11px; color: var(--muted); letter-spacing: .12em; font-variant-numeric: tabular-nums; }
.actions { display: flex; align-items: center; gap: 2px; }
.actions button { display: inline-flex; align-items: center; gap: 4px; min-height: 30px; border: 0; background: transparent; color: var(--muted); font-size: 11px; padding: 5px 8px; border-radius: 7px; transition: color .18s ease, background .18s ease; }
.actions button:hover { color: var(--ink); background: var(--surface-2); }
.actions button.on { color: var(--star); background: var(--star-soft); }
.word-zone, .meaning-zone { cursor: pointer; }
.word-line { display: flex; align-items: center; gap: 8px; }
.speaker { border: 1px solid var(--accent-line); background: var(--accent-soft); color: var(--accent); width: 32px; height: 32px; border-radius: 8px; display: grid; place-items: center; flex: none; transition: background .18s ease, border-color .18s ease; }
.speaker:hover { background: var(--accent-soft); border-color: var(--accent); }
.word { font-size: 34px; line-height: 1.08; letter-spacing: -.045em; font-weight: 600; margin: 2px 0 4px; }
.phonetic { font-size: 12px; color: var(--muted); }
.rule { height: 1px; background: var(--line); margin: 14px 0 10px; }
.senses { display: flex; flex-direction: column; gap: 5px; }
.sense { display: grid; grid-template-columns: 34px 1fr; column-gap: 8px; align-items: start; }
.pos { font-family: "Iowan Old Style", "Palatino Linotype", Georgia, serif; font-style: italic; font-size: 13px; color: var(--accent); line-height: 1.75; white-space: nowrap; }
.def { font-size: 14px; line-height: 1.7; }
.hidden-slot { display: flex; align-items: center; justify-content: center; min-height: 44px; border: 1px dashed var(--line); border-radius: 6px; color: var(--muted); font-size: 12px; }
.meaning-zone .hidden-slot { min-height: 38px; }
.all-senses { display: inline-flex; align-items: center; gap: 6px; margin-top: 10px; padding: 7px 11px; border: 1px solid var(--accent-line); border-radius: 7px; background: var(--accent-soft); color: var(--accent); font-size: 11px; line-height: 1; -webkit-tap-highlight-color: transparent; transition: background .18s ease, border-color .18s ease; }
.all-senses:hover { background: var(--accent-soft); border-color: var(--accent); }
.all-senses span { display: inline-grid; place-items: center; min-width: 17px; height: 17px; padding: 0 4px; border-radius: 999px; background: var(--accent-soft); font-size: 10px; font-variant-numeric: tabular-nums; }
.all-senses-popup { background: var(--surface) !important; }
.all-senses-panel { max-height: 78vh; overflow-y: auto; padding: 22px 20px calc(22px + env(safe-area-inset-bottom)); }
.all-senses-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 14px; }
.all-senses-word { font-size: 32px; line-height: 1.08; letter-spacing: -.02em; font-weight: 500; }
.all-senses-phonetic { margin-top: 5px; color: var(--muted); font-size: 12px; }
.all-senses-close { flex: none; border: 1px solid var(--line); border-radius: 999px; background: transparent; color: var(--muted); padding: 7px 12px; font-size: 11px; }
.all-senses-kicker { margin: 20px 0 10px; color: var(--accent); font-size: 11px; letter-spacing: .12em; font-weight: 700; }
.all-senses-list { display: flex; flex-direction: column; gap: 7px; }
.all-senses-row { display: grid; grid-template-columns: 34px 1fr; column-gap: 8px; align-items: start; }
.all-senses-empty { padding: 14px 0; color: var(--muted); font-size: 13px; }
.done { text-align: center; padding: 40px 24px; }
.done-mark { width: 52px; height: 52px; border-radius: 50%; background: var(--ok); color: var(--paper); display: grid; place-items: center; margin: 0 auto 14px; font-size: 22px; }
.done h2 { font-size: 24px; margin: 0 0 6px; font-weight: 500; }
.done p { font-size: 12px; color: var(--muted); margin: 0 0 18px; }
.bottom { position: fixed; left: 50%; bottom: calc(14px + env(safe-area-inset-bottom)); transform: translateX(-50%); width: min(720px, calc(100% - 24px)); display: flex; align-items: center; gap: 6px; background: var(--bar-bg); backdrop-filter: blur(18px) saturate(140%); border: 1px solid var(--bar-border); border-radius: 12px; padding: 6px; box-shadow: var(--bar-shadow); z-index: 60; }
.hide-actions { display: flex; gap: 2px; flex: 1; min-width: 0; }
.hide-actions button { min-height: 40px; border: 0; background: transparent; border-radius: 8px; padding: 9px 11px; font-size: 12px; color: var(--muted); white-space: nowrap; transition: color .18s ease, background .18s ease; }
.hide-actions button:hover { color: var(--ink); background: var(--surface-2); }
.next { min-height: 40px; border: 0; border-radius: 8px; background: var(--accent-strong); color: #fff; font-weight: 600; padding: 9px 18px; min-width: 118px; font-size: 13px; transition: background .18s ease, transform .18s ease; }
.next:hover { filter: brightness(1.07); }
.next.armed { background: var(--accent-strong); animation: pulse .7s infinite alternate; }
@keyframes pulse { from { opacity: .75; } to { opacity: 1; } }
.overlay { position: fixed; inset: 0; background: var(--overlay-bg); backdrop-filter: blur(4px); display: grid; place-items: center; padding: 20px; z-index: 200; }
.modal { width: min(420px, 100%); background: var(--surface); border: 1px solid var(--line); border-radius: 10px; padding: 26px; box-shadow: var(--modal-shadow); }
.kicker { font-size: 11px; letter-spacing: .18em; color: var(--accent); font-weight: 700; }
.modal h2 { font-size: 30px; margin: 8px 0 6px; font-weight: 500; }
.modal p { margin: 0; font-size: 13px; line-height: 1.7; color: var(--muted); }
.modal-actions { display: flex; gap: 8px; margin-top: 22px; }
.modal-actions button { flex: 1; padding: 12px 10px; border-radius: 12px; font-size: 12px; }
.ghost { border: 1px solid var(--line); background: transparent; color: var(--ink); }
.danger { border: 0; background: var(--accent-strong); color: #fff; }
@media (min-width: 900px) {
  .grid { grid-template-columns: 1fr 1fr; gap: 16px; }
}
</style>
