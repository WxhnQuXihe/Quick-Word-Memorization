<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { showConfirmDialog, showToast } from 'vant'
import { ArrowLeft, ArrowRight, ArrowUpRight, Check, RotateCcw, Star, X } from 'lucide-vue-next'
import { gsap } from 'gsap'
import { getAnnouncements, getAppVersion, getHome, listBooks, selectBook as selectBookApi } from '../api/app'
import { APP_VERSION } from '../version'
import { useAuthStore } from '../stores/auth'

const router = useRouter()
const route = useRoute()
const auth = useAuthStore()
const root = ref<HTMLElement | null>(null)
let gsapContext: ReturnType<typeof gsap.context> | null = null
const home = ref<any>(null)
const books = ref<any[]>([])
const announcements = ref<any[]>([])
const loading = ref(true)
const selectedId = ref<number | null>(null)
const openedId = ref<number | null>(null)
const liftedId = ref<number | null>(null)

const todayLabel = new Date().toLocaleDateString('zh-CN', { month: 'long', day: 'numeric', weekday: 'long' })
const openedBook = computed(() => books.value.find((book) => book.id === openedId.value) || null)
const selectedBook = computed(() => books.value.find((book) => book.id === selectedId.value) || null)

const spineColors = ['#252a36', '#30252d', '#1f3030', '#322c22', '#242630']

function descriptionFor(book: any) {
  return (book.description || '一本词书').trim()
}

function spineHeight(book: any) {
  const length = Math.max(3, Math.min(8, descriptionFor(book).length))
  return 164 + (length - 3) * 7
}

function spineColor(index: number) {
  return spineColors[index % spineColors.length]
}

function isCurrent(book: any) {
  return home.value?.currentBook?.id === book.id
}

function bookLearned(book: any) {
  if (isCurrent(book)) return home.value?.learnedCount || 0
  return book.learnedCount || 0
}

function bookPercent(book: any) {
  if (!book?.wordCount) return 0
  return Math.min(100, Math.round((bookLearned(book) / book.wordCount) * 100))
}

async function load() {
  loading.value = true
  try {
    const token = localStorage.getItem('app_token')
    const [h, b, a] = await Promise.all([
      token ? getHome() : Promise.resolve(null),
      listBooks(),
      getAnnouncements()
    ])
    home.value = h
    books.value = b
    announcements.value = a
    const initial = Number(route.query.open)
    if (initial && b.some((book: any) => book.id === initial)) {
      openedId.value = initial
      selectedId.value = initial
    } else {
      selectedId.value = h?.currentBook?.id || b[0]?.id || null
    }
    await nextTick()
    if (openedId.value) lockBody()
  } finally {
    loading.value = false
  }
}

function lockBody() {
  document.body.style.overflow = 'hidden'
}

function unlockBody() {
  document.body.style.overflow = ''
}

function openBook(book: any) {
  selectedId.value = book.id
  openedId.value = book.id
  lockBody()
  router.replace({ query: { ...route.query, open: String(book.id) } })
}

function closeBook() {
  openedId.value = null
  unlockBody()
  const query = { ...route.query }
  delete query.open
  router.replace({ query })
}

function chooseBook(book: any) {
  selectedId.value = book.id
}

function onBookClick(book: any) {
  chooseBook(book)
}

function onBookDoubleClick(book: any) {
  openBook(book)
}

async function continueStudy(book: any) {
  if (!localStorage.getItem('app_token')) {
    const target = router.resolve({
      name: 'study',
      params: { bookId: book.id },
      query: { name: book.name }
    }).fullPath
    closeBook()
    router.push({ name: 'login', query: { redirect: target } })
    return
  }
  try {
    await selectBookApi(book.id)
    closeBook()
    router.push({ name: 'study', params: { bookId: book.id }, query: { name: book.name } })
  } catch {
    showToast('这本书暂时打不开')
  }
}

function openWords(book: any) {
  closeBook()
  router.push({ name: 'all-words', params: { bookId: book.id }, query: { name: book.name } })
}

function openCollection(path: string) {
  closeBook()
  router.push(path)
}

async function checkUpdate() {
  const info = await getAppVersion()
  if (info?.latestVersion && info.latestVersion !== APP_VERSION) {
    showConfirmDialog({
      title: '发现新版本',
      message: `最新版本 ${info.latestVersion}\n${info.notes || ''}`,
      confirmButtonText: '去下载',
      cancelButtonText: '稍后'
    }).then(() => {
      window.open(info.downloadUrl, '_blank')
    }).catch(() => {})
  }
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape' && openedId.value) closeBook()
}

onMounted(async () => {
  await load()
  checkUpdate()
  window.addEventListener('keydown', onKeydown)
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    nextTick(() => {
      gsapContext = gsap.context(() => {
        gsap.from('.book-spine', { y: 22, autoAlpha: 0, duration: .5, stagger: .06, ease: 'power3.out' })
        gsap.from('.library-card', { autoAlpha: 0, y: 12, duration: .45, ease: 'power2.out' })
      }, root.value || undefined)
    })
  }
})

onBeforeUnmount(() => {
  unlockBody()
  window.removeEventListener('keydown', onKeydown)
  gsapContext?.revert()
})
</script>

<template>
  <div ref="root" class="page shelf-page">
    <header class="shelf-hero">
      <div class="shelf-copy">
        <div class="eyebrow">书桌 · 词书</div>
        <h1 class="serif">书架</h1>
        <p class="shelf-sub">Hi，{{ auth.name || '神也' }}。即将成神</p>
      </div>
      <div class="shelf-side">
        <div class="date">{{ todayLabel }}</div>
        <div class="streak"><b>{{ home?.streakDays || 0 }}</b><span>天连续</span></div>
      </div>
    </header>

    <details v-if="announcements.length" class="notice">
      <summary>
        <span class="notice-label">公告</span>
        <b class="serif">{{ announcements[0].title }}</b>
        <span class="notice-time">{{ (announcements[0].publishTime || announcements[0].createTime || '').replace('T', ' ').slice(0, 10) }}</span>
      </summary>
      <p>{{ announcements[0].content }}</p>
    </details>

    <div v-if="loading" class="card skeleton">正在把书一本本摆上架…</div>

    <template v-else>
      <section class="card library-card">
        <div class="library-head">
          <span>{{ books.length }} 本词书</span>
          <span class="library-state" :class="{ picked: !!selectedBook }" aria-live="polite">{{ selectedBook ? `已选 · ${selectedBook.name}` : '单击选中 · 双击翻开' }}</span>
        </div>
        <div v-if="books.length" class="shelf-scene">
          <div class="spine-row">
            <button
              v-for="(book, index) in books"
              :key="book.id"
              type="button"
              class="book-spine"
              :class="{ selected: selectedId === book.id, lifted: liftedId === book.id, current: isCurrent(book) }"
              :style="{ '--spine': spineColor(index), '--spine-height': `${spineHeight(book)}px` }"
              :aria-label="`${book.name}，${descriptionFor(book)}${isCurrent(book) ? '，当前在读' : ''}`"
              :aria-pressed="selectedId === book.id"
              @click.stop="onBookClick(book)"
              @dblclick="onBookDoubleClick(book)"
              @keydown.enter.prevent="openBook(book)"
            >
              <span class="spine-desc">{{ descriptionFor(book) }}</span>
            </button>
          </div>
          <div class="shelf-board" aria-hidden="true"></div>
        </div>
        <div v-else class="empty-card">
          <div class="empty-mark">书</div>
          <h2 class="serif">书架还空着</h2>
          <p>等一本词书被放上来。</p>
        </div>

        <div v-if="selectedBook" class="selected-line">
          <div class="selected-copy">
            <span class="selected-kicker">{{ isCurrent(selectedBook) ? '正在读' : '已选中' }}</span>
            <b>{{ selectedBook.name }}</b>
            <span>{{ descriptionFor(selectedBook) }} · {{ selectedBook.wordCount?.toLocaleString() }} 词</span>
          </div>
          <button type="button" class="text-action" @click="openBook(selectedBook)">翻开 <ArrowUpRight :size="13" :stroke-width="1.8" /></button>
        </div>
      </section>

      <section class="quick">
        <button class="mini" type="button" @click="router.push('/favorites')">
          <span class="mini-icon"><Star :size="17" :stroke-width="1.7" /></span>
          <span class="mini-label">收藏夹</span>
          <b>{{ home?.favoriteCount || 0 }}</b>
        </button>
        <button class="mini" type="button" @click="router.push('/known')">
          <span class="mini-icon"><Check :size="17" :stroke-width="2" /></span>
          <span class="mini-label">熟词本</span>
          <b>{{ home?.knownCount || 0 }}</b>
        </button>
      </section>

      <p class="shelf-hint">书脊上的字越密，故事越长。别急着读完，今晚只翻一页。</p>
    </template>

    <teleport to="body">
      <transition name="book-open">
        <div v-if="openedBook" class="book-overlay" @click.self="closeBook">
          <article class="book-modal">
            <div class="book-pages">
              <section class="book-page left-page">
                <div class="page-top"><span>词书 {{ String(openedBook.id).padStart(2, '0') }}</span><span>{{ isCurrent(openedBook) ? '正在读' : '待翻' }}</span></div>
                <div class="page-title">
                  <span class="page-seal">神</span>
                  <h2 class="serif">{{ openedBook.name }}</h2>
                  <p>{{ descriptionFor(openedBook) }}</p>
                </div>
                <div class="page-progress">
                  <div class="progress-ring" :style="{ '--p': bookPercent(openedBook) + '%' }">
                    <span><b>{{ bookPercent(openedBook) }}%</b><small>完成</small></span>
                  </div>
                  <div class="progress-side">
                    <div><b>{{ bookLearned(openedBook) }}</b><span> / {{ openedBook.wordCount?.toLocaleString() }} 词</span></div>
                    <p>第 {{ openedBook.currentRoundNo || 1 }} 轮 · 正在翻阅</p>
                  </div>
                </div>
                <div class="page-foot">神也背单词 · 书桌</div>
              </section>

              <section class="book-page right-page">
                <button type="button" class="book-close" aria-label="合上书本" @click="closeBook">合上 <X :size="13" :stroke-width="1.8" /></button>
                <div class="page-top"><span>目录</span><span>01</span></div>
                <h3 class="serif">{{ isCurrent(openedBook) ? '继续读这一本' : '从这一本开始' }}</h3>
                <div class="page-actions">
                  <button type="button" class="page-primary" @click="continueStudy(openedBook)">
                    <span>{{ isCurrent(openedBook) ? '继续背' : '开始背' }}</span><ArrowUpRight :size="15" :stroke-width="1.8" />
                  </button>
                  <button type="button" class="page-item" @click="openWords(openedBook)"><span>查看全部单词</span><ArrowRight :size="14" :stroke-width="1.7" /></button>
                  <button type="button" class="page-item" @click="openCollection('/favorites')"><span>收藏夹</span><ArrowRight :size="14" :stroke-width="1.7" /></button>
                  <button type="button" class="page-item" @click="openCollection('/known')"><span>熟词本</span><ArrowRight :size="14" :stroke-width="1.7" /></button>
                  <button type="button" class="page-item subtle" @click="closeBook"><span>换一本书</span><RotateCcw :size="14" :stroke-width="1.7" /></button>
                </div>
                <div class="page-foot">记忆不是冲刺，是一盏一盏亮起来的灯。</div>
              </section>
            </div>
          </article>
        </div>
      </transition>
    </teleport>
  </div>
</template>

<style scoped>
.shelf-page { padding-top: 14px; }
.shelf-hero { display: flex; align-items: flex-start; justify-content: space-between; gap: 18px; padding: 14px 2px 22px; }
.eyebrow { font-family: ui-monospace, monospace; font-size: 9px; letter-spacing: .18em; color: var(--muted); margin-bottom: 8px; }
.shelf-hero h1 { margin: 0 0 5px; font-size: 36px; line-height: 1; font-weight: 500; letter-spacing: -.05em; }
.shelf-sub { margin: 0; color: var(--accent); font-size: 12px; letter-spacing: .06em; }
.shelf-side { flex: none; text-align: right; }
.date { color: var(--muted); font-size: 11px; margin: 4px 0 9px; white-space: nowrap; }
.streak { display: inline-flex; align-items: baseline; gap: 4px; border: 1px solid var(--line); border-radius: 999px; padding: 7px 11px; background: var(--surface); color: var(--muted); }
.streak b { font-family: ui-monospace, monospace; font-size: 16px; color: var(--accent); font-weight: 600; }
.streak span { font-size: 10px; }
.notice { margin-bottom: 14px; padding: 0 14px; background: rgba(180, 67, 47, .035); border: 1px solid rgba(180, 67, 47, .16); border-radius: 10px; }
.notice summary { display: flex; align-items: center; gap: 8px; padding: 11px 0; cursor: pointer; list-style: none; }
.notice summary::-webkit-details-marker { display: none; }
.notice-label { color: var(--accent); font-family: ui-monospace, monospace; font-size: 9px; letter-spacing: .1em; }
.notice summary b { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 13px; font-weight: 500; }
.notice-time { margin-left: auto; flex: none; font-family: ui-monospace, monospace; font-size: 8px; color: var(--muted); }
.notice p { margin: 0 0 12px; padding-top: 10px; border-top: 1px solid rgba(180,67,47,.12); font-size: 11px; line-height: 1.7; color: var(--muted); white-space: pre-wrap; }
.skeleton { color: var(--muted); font-size: 13px; }
.library-card { padding: 18px 20px 16px; overflow: hidden; }
.library-head { display: flex; justify-content: space-between; gap: 12px; color: var(--muted); font-family: ui-monospace, monospace; font-size: 9px; letter-spacing: .1em; text-transform: uppercase; }
.library-state { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.library-state.picked { color: var(--accent); }
.shelf-scene { position: relative; padding: 34px 8px 15px; perspective: 1200px; }
.spine-row { display: flex; align-items: flex-end; justify-content: center; gap: clamp(8px, 2.5vw, 24px); min-height: 224px; padding: 0 12px; transform-style: preserve-3d; }
.book-spine {
  position: relative; display: flex; flex-direction: column; align-items: center; width: clamp(36px, 6vw, 49px); height: var(--spine-height);
  padding: 14px 6px 10px; border: 0; border-radius: 4px 3px 2px 2px; background: var(--spine); color: #f4eddc; cursor: pointer;
  box-shadow: 7px 9px 0 rgba(44, 34, 24, .14), 0 16px 24px rgba(44,34,24,.12), inset 2px 0 rgba(255,255,255,.12), inset -3px 0 rgba(0,0,0,.16);
  transition: transform .26s cubic-bezier(.2,.8,.2,1), box-shadow .26s ease; transform-origin: bottom center;
  transform: rotateY(-7deg); transform-style: preserve-3d;
}
.book-spine::before {
  content: ''; position: absolute; top: 3px; right: -6px; bottom: 1px; width: 6px;
  background: linear-gradient(90deg, rgba(0,0,0,.28), rgba(255,255,255,.08));
  transform: skewY(-2deg); pointer-events: none;
}
.book-spine::after {
  content: ''; position: absolute; left: 4px; right: 4px; top: 3px; height: 1px;
  background: rgba(255,255,255,.22); pointer-events: none;
}
.book-spine:nth-child(2n) { transform: translateY(3px) rotateY(-7deg) rotateZ(.7deg); }
.book-spine:nth-child(3n) { transform: translateY(-2px) rotateY(-7deg) rotateZ(-.5deg); }
.book-spine:hover, .book-spine.selected, .book-spine.lifted {
  transform: translateY(-22px) rotateY(0) rotateX(2deg) rotateZ(0);
  box-shadow: 12px 22px 0 rgba(44,34,24,.1), 0 24px 34px rgba(44,34,24,.2), inset 2px 0 rgba(255,255,255,.15), inset -3px 0 rgba(0,0,0,.16);
  z-index: 2;
}
.book-spine.selected { animation: spine-pop .34s cubic-bezier(.2,.8,.2,1); }
.book-spine.current { outline: 1px solid rgba(180,67,47,.55); outline-offset: 3px; }
.book-spine:focus-visible { outline: 2px solid var(--accent); outline-offset: 4px; }
.spine-mark { position: absolute; top: 7px; left: 50%; transform: translateX(-50%); color: #f2d68d; font-size: 8px; letter-spacing: .1em; white-space: nowrap; }
.spine-desc { writing-mode: vertical-rl; text-orientation: mixed; margin-top: 6px; color: rgba(244,237,220,.84); font-family: "Songti SC", "STSong", serif; font-size: 10px; letter-spacing: .1em; line-height: 1.55; max-height: 66%; overflow: hidden; }
.spine-bottom { position: absolute; bottom: 9px; left: 50%; transform: translateX(-50%) rotate(180deg); writing-mode: vertical-rl; font-family: ui-monospace, monospace; font-size: 6px; letter-spacing: .08em; color: rgba(244,237,220,.38); }
.shelf-board {
  height: 14px; margin: 0 -20px -16px; background: linear-gradient(180deg, #c3ad89, #907a5c 48%, #6c5944);
  box-shadow: 0 9px 15px rgba(72, 54, 33, .18), 0 2px 0 rgba(255,255,255,.2) inset;
  transform: rotateX(14deg); transform-origin: top center;
}
.selected-line { display: flex; align-items: center; justify-content: space-between; gap: 16px; margin: 22px 0 0; padding-top: 14px; border-top: 1px solid var(--line); }
.selected-copy { min-width: 0; }
.selected-copy b { display: block; margin: 2px 0 3px; font-family: "Songti SC", serif; font-size: 17px; font-weight: 500; }
.selected-copy span:last-child { display: block; color: var(--muted); font-size: 10px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.selected-kicker { color: var(--accent); font-family: ui-monospace, monospace; font-size: 8px; letter-spacing: .12em; }
.text-action { flex: none; border: 1px solid transparent; background: transparent; color: var(--accent); padding: 8px 10px; font-size: 12px; cursor: pointer; box-shadow: 3px 3px 0 rgba(180,67,47,.12); }
.text-action:hover { border-color: var(--accent); transform: translateY(-1px); }
.quick { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-top: 12px; }
.mini { border: 1px solid var(--line); background: var(--surface); border-radius: 0; padding: 15px 16px; text-align: left; display: grid; grid-template-columns: 24px 1fr auto; align-items: center; column-gap: 7px; row-gap: 2px; box-shadow: 4px 4px 0 rgba(44,34,24,.08); transition: transform .18s ease, box-shadow .18s ease; }
.mini:hover { transform: translate(-1px,-2px); box-shadow: 6px 7px 0 rgba(44,34,24,.1); }
.mini:active { transform: translate(1px,1px); box-shadow: 1px 1px 0 rgba(44,34,24,.08); }
.mini-icon { grid-row: span 2; color: var(--star); font-size: 17px; }
.mini-label { font-size: 11px; color: var(--muted); }
.mini b { grid-row: span 2; grid-column: 3; font-family: ui-monospace, monospace; font-size: 22px; font-weight: 400; }
.shelf-hint { margin: 23px 2px 0; color: #938a7c; font-family: "Songti SC", serif; font-size: 11px; line-height: 1.8; letter-spacing: .04em; }
.channel-links { display: flex; gap: 20px; margin-top: 24px; border-top: 1px solid var(--line); padding-top: 14px; }
.channel-link { display: flex; align-items: center; gap: 12px; border: 0; border-bottom: 1px solid transparent; background: transparent; color: var(--muted); cursor: pointer; padding: 4px 0; font-size: 11px; }
.channel-link:hover { color: var(--accent); border-color: var(--accent); }
.empty-card { text-align: center; padding: 34px 20px 26px; }
.empty-mark { width: 52px; height: 52px; border: 1px solid var(--line); border-radius: 50%; display: grid; place-items: center; margin: 0 auto 14px; color: var(--accent); font-family: "Iowan Old Style", Georgia, serif; font-size: 24px; }
.empty-card h2 { font-size: 23px; margin: 0 0 6px; font-weight: 500; }
.empty-card p { color: var(--muted); font-size: 12px; margin: 0; }

.book-overlay { position: fixed; inset: 0; z-index: 80; display: grid; place-items: center; padding: 30px 20px; background: rgba(20, 17, 12, .72); backdrop-filter: blur(7px); perspective: 1600px; }
.book-modal {
  position: relative; width: min(930px, 100%); max-height: 88vh; overflow: auto;
  background: #ede3d0; border: 1px solid rgba(44,34,24,.18);
  box-shadow: 0 45px 100px rgba(0,0,0,.42), 18px 18px 0 rgba(180,67,47,.18), inset 0 0 0 1px rgba(255,255,255,.22);
  transform-style: preserve-3d;
}
.book-modal::after {
  content: ''; position: absolute; z-index: 3; top: 0; bottom: 0; left: 50%; width: 30px;
  transform: translateX(-50%); pointer-events: none;
  background: linear-gradient(90deg, transparent, rgba(64,48,31,.16) 42%, rgba(255,255,255,.12) 50%, rgba(64,48,31,.16) 58%, transparent);
}
.book-close { position: absolute; z-index: 4; top: 18px; right: 18px; display: inline-flex; align-items: center; gap: 5px; padding: 7px 9px; border: 1px solid rgba(26,23,19,.18); background: transparent; color: var(--muted); font-size: 9px; letter-spacing: .12em; cursor: pointer; }
.book-close:hover { color: var(--accent); border-color: var(--accent); }
.book-pages { display: grid; grid-template-columns: 1fr 1fr; min-height: 470px; position: relative; transform-style: preserve-3d; }
.book-page { position: relative; display: flex; flex-direction: column; padding: 32px 34px 22px; background: #f7f0e2; }
.book-page:first-child { box-shadow: inset -22px 0 28px -26px rgba(74,55,35,.4); }
.book-page + .book-page { border-left: 1px solid #d8cbb7; background: #fbf6eb; box-shadow: inset 22px 0 28px -26px rgba(74,55,35,.32); }
.book-page::before { content: ''; position: absolute; inset: 12px; border: 1px solid rgba(180,67,47,.12); pointer-events: none; }
.page-top { display: flex; justify-content: space-between; gap: 12px; color: #978b79; font-family: ui-monospace, monospace; font-size: 8px; letter-spacing: .13em; }
.right-page .page-top { padding-right: 70px; }
.page-title { margin: 50px 0 0; }
.page-seal { display: grid; place-items: center; width: 34px; height: 34px; margin-bottom: 15px; border: 1px solid var(--accent); border-radius: 50%; color: var(--accent); font-family: "Songti SC", serif; font-size: 17px; }
.page-title h2 { margin: 0 0 8px; font-family: "Songti SC", "STSong", serif; font-size: clamp(28px, 4vw, 44px); font-weight: 500; letter-spacing: -.06em; line-height: 1.1; }
.page-title p { margin: 0; color: var(--accent); font-family: "Songti SC", serif; font-size: 15px; letter-spacing: .08em; }
.page-progress { margin: auto 0 0; padding-top: 34px; display: flex; align-items: center; gap: 18px; }
.progress-ring {
  --p: 0%;
  position: relative; flex: none; width: 112px; height: 112px; border-radius: 50%;
  background: conic-gradient(var(--accent) var(--p), var(--surface-2) 0);
  box-shadow: 0 0 0 1px var(--line), 0 12px 28px rgba(0,0,0,.12);
  display: grid; place-items: center;
}
.progress-ring::before {
  content: ""; position: absolute; inset: 8px; border-radius: 50%;
  background: var(--surface); border: 1px solid var(--line);
}
.progress-ring span { position: relative; z-index: 1; display: flex; flex-direction: column; align-items: center; }
.progress-ring b { color: var(--accent); font-family: var(--font-sans); font-size: 24px; line-height: 1; font-weight: 700; letter-spacing: -.04em; }
.progress-ring small { margin-top: 5px; color: var(--muted); font-size: 9px; letter-spacing: .12em; }
.progress-side { min-width: 0; }
.progress-side div { color: var(--muted); font-size: 10px; }
.progress-side b { color: var(--ink); font-family: var(--font-sans); font-size: 20px; font-weight: 600; }
.progress-side p { margin: 7px 0 0; color: var(--muted); font-size: 10px; }
.page-foot { margin-top: 28px; color: #a19480; font-family: ui-monospace, monospace; font-size: 8px; letter-spacing: .1em; }
.right-page h3 { margin: 51px 0 24px; font-family: "Songti SC", serif; font-size: 25px; font-weight: 500; letter-spacing: -.04em; }
.page-actions { display: flex; flex-direction: column; gap: 8px; }
.page-primary, .page-item { display: flex; align-items: center; justify-content: space-between; width: 100%; border: 1px solid var(--line); background: transparent; color: var(--ink); padding: 13px 14px; text-align: left; cursor: pointer; font-size: 12px; }
.page-primary { border-color: var(--ink); background: var(--ink); color: #fffaf0; }
.page-primary:hover { background: var(--accent); border-color: var(--accent); }
.page-item:hover { border-color: var(--accent); color: var(--accent); }
.page-item.subtle { border-color: transparent; color: var(--muted); }
.gate-mask { position: fixed; inset: 0; z-index: 100; display: grid; place-items: center; padding: 20px; background: rgba(8,8,7,.72); backdrop-filter: blur(4px); }
.gate-card { width: min(390px, 100%); padding: 28px; background: var(--surface); border: 1px solid var(--line); box-shadow: 16px 20px 0 rgba(0,0,0,.15); }
.gate-kicker { margin: 0 0 18px; color: var(--accent); font-family: ui-monospace, monospace; font-size: 9px; letter-spacing: .15em; }
.gate-card h3 { margin: 0 0 6px; font-family: "Songti SC", serif; font-size: 27px; font-weight: 500; letter-spacing: -.05em; }
.gate-help { margin: 0 0 20px; color: var(--muted); font-size: 12px; }
.gate-card input { width: 100%; padding: 12px 13px; border: 1px solid var(--line); background: var(--paper); color: var(--ink); outline: 0; font: inherit; }
.gate-card input:focus { border-color: var(--accent); }
.gate-actions { display: flex; justify-content: flex-end; gap: 16px; margin-top: 18px; }
.gate-actions button { border: 0; background: transparent; cursor: pointer; padding: 7px 0; font-size: 12px; }
.gate-cancel { color: var(--muted); }
.gate-enter { color: var(--accent); }
.book-open-enter-active { animation: book-overlay-in .28s ease both; }
.book-open-enter-active .book-modal { animation: book-open-in .62s cubic-bezier(.16,.82,.22,1) both; }
.book-open-leave-active { animation: book-overlay-out .2s ease both; }
.book-open-leave-active .book-modal { animation: book-close-out .22s ease both; }
.book-open-enter-from, .book-open-leave-to { opacity: 0; }
@keyframes book-overlay-in { from { opacity: 0; } to { opacity: 1; } }
@keyframes book-overlay-out { from { opacity: 1; } to { opacity: 0; } }
@keyframes book-open-in {
  0% { opacity: 0; transform: perspective(1400px) rotateY(-12deg) translateY(28px) scale(.92); }
  62% { opacity: 1; transform: perspective(1400px) rotateY(2deg) translateY(-3px) scale(1.008); }
  100% { opacity: 1; transform: perspective(1400px) rotateY(0) translateY(0) scale(1); }
}
@keyframes book-close-out {
  from { opacity: 1; transform: perspective(1400px) rotateY(0) translateY(0) scale(1); }
  to { opacity: 0; transform: perspective(1400px) rotateY(-6deg) translateY(14px) scale(.97); }
}
@keyframes spine-pop {
  0% { transform: translateY(0) rotateY(-7deg) rotateX(0); }
  55% { transform: translateY(-29px) rotateY(-2deg) rotateX(3deg); }
  100% { transform: translateY(-22px) rotateY(0) rotateX(2deg); }
}
@media (min-width: 900px) {
  .shelf-page { max-width: 1020px; }
  .book-spine { width: clamp(42px, 5vw, 58px); }
  .spine-row { gap: clamp(14px, 3vw, 36px); }
}
@media (max-width: 760px) {
  .shelf-hero h1 { font-size: 32px; }
  .library-card { padding: 16px 14px 14px; }
  .library-head { display: flex; justify-content: space-between; gap: 8px; line-height: 1.4; font-size: 8px; }
  .spine-row { gap: 9px; padding: 0 4px; min-height: 205px; }
  .book-spine { width: 38px; }
  .selected-line { align-items: flex-end; }
  .book-overlay { padding: 14px 10px; }
  .book-modal { max-height: 92vh; }
  .book-pages { display: block; min-height: 0; }
  .book-page { min-height: 370px; padding: 27px 24px 20px; }
  .book-page + .book-page { border-left: 0; border-top: 1px solid #d8cbb7; }
  .page-title { margin-top: 32px; }
  .right-page h3 { margin-top: 32px; }
  .page-foot { margin-top: 22px; }
  .channel-links { justify-content: space-between; gap: 10px; }
  .quick { gap: 9px; }
}

/* Linear direction: graphite planes, one indigo signal, flat book surfaces. */
.shelf-page { padding-top: 18px; }
.shelf-hero h1 { font-size: 32px; font-weight: 600; letter-spacing: -.045em; }
.shelf-sub { color: var(--muted); font-size: 12px; }
.date, .library-head, .shelf-hint { font-family: var(--font-sans); }
.library-head { font-size: 11px; letter-spacing: 0; text-transform: none; }
.library-card { padding: 18px 20px 16px; }
.shelf-scene { perspective: none; padding: 30px 4px 8px; }
.spine-row { transform-style: flat; gap: clamp(10px, 2.2vw, 20px); min-height: 218px; }
.book-spine {
  width: clamp(42px, 6vw, 54px);
  border: 1px solid rgba(255,255,255,.1);
  border-radius: 6px;
  background: var(--spine);
  color: #f1f2f6;
  box-shadow: none;
  transform: none;
  touch-action: manipulation;
}
.book-spine::before, .book-spine::after { display: none; }
.book-spine:nth-child(2n), .book-spine:nth-child(3n) { transform: none; }
.book-spine:hover, .book-spine.selected, .book-spine.lifted {
  transform: translateY(-10px);
  border-color: var(--accent);
  box-shadow: 0 0 0 1px var(--accent), 0 18px 34px rgba(0,0,0,.38);
  z-index: 2;
}
.book-spine.selected { animation: none; }
.book-spine.current { outline: none; }
.book-spine.current::after { display: block; content: ''; position: absolute; left: 50%; bottom: 9px; width: 5px; height: 5px; transform: translateX(-50%); border-radius: 50%; background: var(--accent); }
.spine-mark { color: var(--accent); font-family: var(--font-sans); }
.spine-desc { color: rgba(241,242,246,.86); font-family: var(--font-sans); font-size: 10px; font-weight: 500; letter-spacing: .08em; }
.shelf-board { height: 1px; margin: 0 -2px; background: var(--line); box-shadow: none; transform: none; }
.selected-line { margin-top: 18px; padding-top: 14px; }
.selected-copy b { font-family: var(--font-sans); font-size: 15px; font-weight: 600; }
.selected-kicker { font-family: var(--font-sans); font-size: 9px; letter-spacing: .04em; }
.text-action { border: 1px solid var(--line); border-radius: 7px; box-shadow: none; color: var(--accent); }
.text-action:hover { background: var(--surface-2); transform: none; }
.quick { gap: 10px; margin-top: 10px; }
.mini { border-radius: 10px; box-shadow: none; }
.mini:hover { transform: none; background: var(--surface-2); box-shadow: none; }
.mini:active { transform: none; box-shadow: none; }
.shelf-hint { color: var(--muted); font-size: 11px; }
.notice { background: var(--accent-soft); border-color: var(--accent-line); }
.notice p { border-color: var(--accent-line); }
.book-overlay { background: var(--overlay-bg); backdrop-filter: blur(4px); }
.book-modal { background: var(--surface); border: 1px solid var(--line); border-radius: 12px; box-shadow: var(--modal-shadow); }
.book-modal::after { display: none; }
.book-pages { min-height: 440px; }
.book-page { background: var(--surface); }
.book-page:first-child { box-shadow: inset -20px 0 28px -30px rgba(0,0,0,.9); }
.book-page + .book-page { border-left: 1px solid var(--line); background: var(--surface-2); box-shadow: inset 20px 0 28px -30px rgba(0,0,0,.9); }
.book-page::before { border-color: rgba(139,147,255,.13); }
.page-top, .page-foot { color: var(--muted); font-family: var(--font-sans); }
.page-seal { border-color: var(--accent); color: var(--accent); }
.page-title h2 { font-family: var(--font-sans); font-weight: 600; letter-spacing: -.05em; }
.page-title p { color: var(--accent); font-family: var(--font-sans); font-size: 13px; }
.page-progress .progress-ring { background: conic-gradient(var(--accent) var(--p), var(--surface-2) 0); }
.page-progress .progress-ring b { color: var(--accent); }
.book-close { right: 16px; top: 16px; border-color: var(--line); color: var(--muted); }
.book-close:hover { color: var(--accent); border-color: var(--accent); }
.right-page .page-top { padding-right: 74px; }
.right-page h3 { font-family: var(--font-sans); font-weight: 600; }
.page-primary { border-color: var(--accent-strong); background: var(--accent-strong); color: #fff; }
.page-primary:hover { background: var(--accent); border-color: var(--accent); }
.page-item { border-color: var(--line); background: var(--surface); border-radius: 7px; }
.page-item:hover { border-color: var(--accent); color: var(--accent); background: var(--surface-2); }
.page-item.subtle { border-color: transparent; background: transparent; }
.empty-mark { font-family: var(--font-sans); }
@media (max-width: 760px) {
  .book-page + .book-page { border-top: 1px solid var(--line); }
  .book-spine { width: 38px; }
  .shelf-scene { padding-top: 24px; }
  .spine-row { min-height: 196px; }
}

/* Mobile and tablet: a real flat shelf, every spine on the same baseline. */
@media (max-width: 1024px), (hover: none) and (pointer: coarse) {
  .shelf-scene {
    perspective: none;
    padding: 24px 4px 8px;
  }
  .spine-row {
    transform-style: flat;
    align-items: flex-end;
    gap: 9px;
    min-height: 222px;
    padding: 0 4px;
  }
  .book-spine {
    width: 46px;
    height: 196px !important;
    transform: none !important;
    transform-style: flat;
    border: 1px solid rgba(255, 255, 255, .1);
    border-radius: 6px;
    box-shadow: 0 8px 18px rgba(0, 0, 0, .2);
    touch-action: manipulation;
  }
  .book-spine::before,
  .book-spine::after {
    display: none;
  }
  .book-spine:nth-child(2n),
  .book-spine:nth-child(3n) {
    transform: none !important;
  }
  .book-spine:hover,
  .book-spine.selected,
  .book-spine.lifted {
    transform: none !important;
    border-color: var(--accent);
    box-shadow: 0 0 0 1px var(--accent), 0 10px 22px rgba(0, 0, 0, .24);
    z-index: 2;
  }
  .book-spine.selected {
    animation: none;
  }
  .book-spine.current {
    outline: none;
  }
  .book-spine.current::after {
    display: block;
    content: "";
    position: absolute;
    left: 50%;
    bottom: 9px;
    width: 5px;
    height: 5px;
    transform: translateX(-50%);
    border-radius: 50%;
    background: var(--accent);
  }
  .shelf-board {
    height: 1px;
    margin: 0 -2px;
    transform: none;
    background: var(--line);
    box-shadow: none;
  }
}

@media (min-width: 600px) and (max-width: 1024px),
  (min-width: 600px) and (hover: none) and (pointer: coarse) {
  .spine-row {
    gap: 16px;
    min-height: 246px;
  }
  .book-spine {
    width: 54px;
    height: 220px !important;
  }
}
</style>
