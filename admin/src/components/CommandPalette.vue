<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch, type Component } from 'vue'
import { useRouter } from 'vue-router'
import {
  BookOpen, CornerDownLeft, LayoutDashboard, LibraryBig, FileText, Upload, Users, MessageSquare, Megaphone, Settings, User, LogOut, Search
} from 'lucide-vue-next'
import { listUsers, listWords } from '../api/admin'

const props = defineProps<{ open: boolean }>()
const emit = defineEmits<{ (e: 'update:open', v: boolean): void; (e: 'logout'): void }>()
const router = useRouter()

interface Item {
  id: string
  group: string
  icon: Component
  title: string
  sub: string
  go: () => void
}

const q = ref('')
const sel = ref(0)
const inputEl = ref<HTMLInputElement | null>(null)
const words = ref<any[]>([])
const users = ref<any[]>([])
const searching = ref(false)
let seq = 0
let timer = 0

const routes: Item[] = [
  { id: 'r-0', group: '页面', icon: LayoutDashboard, title: '总览', sub: 'Overview · /', go: () => go('/') },
  { id: 'r-1', group: '页面', icon: LibraryBig, title: '词书', sub: 'Wordbooks · /wordbooks', go: () => go('/wordbooks') },
  { id: 'r-2', group: '页面', icon: FileText, title: '词条', sub: 'Words · /words', go: () => go('/words') },
  { id: 'r-3', group: '页面', icon: Upload, title: '导入', sub: 'Imports · /imports', go: () => go('/imports') },
  { id: 'r-4', group: '页面', icon: Users, title: '用户', sub: 'Users · /users', go: () => go('/users') },
  { id: 'r-5', group: '页面', icon: MessageSquare, title: '反馈', sub: 'Feedback · /feedback', go: () => go('/feedback') },
  { id: 'r-6', group: '页面', icon: Megaphone, title: '公告', sub: 'Announcements · /announcements', go: () => go('/announcements') },
  { id: 'r-7', group: '页面', icon: Settings, title: '系统与接口', sub: 'System · /system', go: () => go('/system') }
]

const ql = computed(() => q.value.trim().toLowerCase())

function firstMeaning(w: any) {
  const line = String(w?.meaning || '').split('\n')[0] || ''
  return line.length > 26 ? line.slice(0, 26) + '…' : line
}

const items = computed<Item[]>(() => {
  const text = ql.value
  const out: Item[] = text
    ? routes.filter((r) => r.title.toLowerCase().includes(text) || r.sub.toLowerCase().includes(text))
    : [...routes]

  for (const w of words.value.slice(0, 6)) {
    out.push({
      id: `w${w.id}`,
      group: '词条',
      icon: BookOpen,
      title: w.word,
      sub: [w.phoneticUk || w.phoneticUs, firstMeaning(w)].filter(Boolean).join(' · '),
      go: () => go('/words', { kw: w.word })
    })
  }
  for (const u of users.value.slice(0, 4)) {
    out.push({
      id: `u${u.id}`,
      group: '用户',
      icon: User,
      title: u.nickname || u.username,
      sub: `@${u.username}`,
      go: () => go('/users', { kw: u.username })
    })
  }
  out.push({ id: 'a-logout', group: '操作', icon: LogOut, title: '退出登录', sub: '清除本地令牌并回到登录页', go: () => { close(); emit('logout') } })
  return out
})

const display = computed(() => {
  const list = items.value
  return list.map((it, i) => ({ ...it, i, head: i === 0 || list[i - 1].group !== it.group }))
})

function close() {
  emit('update:open', false)
}

function go(path: string, query?: Record<string, string>) {
  close()
  router.push({ path, query })
}

function move(d: number) {
  const n = items.value.length
  if (!n) return
  sel.value = (sel.value + d + n) % n
  nextTick(() => document.getElementById(`cmdk-${sel.value}`)?.scrollIntoView({ block: 'nearest' }))
}

function enter() {
  items.value[sel.value]?.go()
}

function onKey(e: KeyboardEvent) {
  const k = e.key.toLowerCase()
  if ((e.ctrlKey || e.metaKey) && k === 'k') {
    e.preventDefault()
    emit('update:open', !props.open)
    return
  }
  if (!props.open) return
  if (e.key === 'Escape') {
    e.preventDefault()
    close()
  } else if (e.key === 'ArrowDown') {
    e.preventDefault()
    move(1)
  } else if (e.key === 'ArrowUp') {
    e.preventDefault()
    move(-1)
  } else if (e.key === 'Enter') {
    if (e.isComposing) return
    e.preventDefault()
    enter()
  }
}

watch(q, () => {
  sel.value = 0
  const text = q.value.trim()
  window.clearTimeout(timer)
  const my = ++seq
  if (!text) {
    words.value = []
    users.value = []
    searching.value = false
    return
  }
  searching.value = true
  timer = window.setTimeout(async () => {
    try {
      const [wr, ur] = await Promise.all([
        listWords(1, 6, text).catch(() => null),
        listUsers(1, 4, text).catch(() => null)
      ])
      if (my !== seq) return
      words.value = wr?.records || []
      users.value = ur?.records || []
    } finally {
      if (my === seq) searching.value = false
    }
  }, 220)
})

watch(
  () => props.open,
  async (o) => {
    if (!o) return
    q.value = ''
    words.value = []
    users.value = []
    sel.value = 0
    await nextTick()
    inputEl.value?.focus()
  }
)

onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKey)
  window.clearTimeout(timer)
})
</script>

<template>
  <Teleport to="body">
    <Transition name="cmdk">
      <div v-if="open" class="cmdk-scrim" @mousedown.self="close">
        <div class="cmdk-box" role="dialog" aria-modal="true" aria-label="命令面板">
          <div class="cmdk-top">
            <Search :size="16" :stroke-width="1.7" class="cmdk-ic" />
            <input ref="inputEl" v-model="q" class="cmdk-input" type="text" placeholder="搜索词条、用户，或跳到页面…" autocomplete="off" spellcheck="false" />
            <span v-if="searching" class="cmdk-busy">SEARCHING</span>
            <kbd>ESC</kbd>
          </div>
          <div class="cmdk-list">
            <template v-for="it in display" :key="it.id">
              <div v-if="it.head" class="cmdk-group">{{ it.group }}</div>
              <button
                :id="`cmdk-${it.i}`"
                class="cmdk-item"
                :class="{ on: it.i === sel }"
                type="button"
                @mouseenter="sel = it.i"
                @click="it.go()"
              >
                <span class="cmdk-icon"><component :is="it.icon" :size="15" :stroke-width="1.7" /></span>
                <span class="cmdk-main"><b>{{ it.title }}</b><em>{{ it.sub }}</em></span>
                <CornerDownLeft v-if="it.i === sel" :size="13" :stroke-width="1.7" class="cmdk-ret" />
              </button>
            </template>
          </div>
          <div class="cmdk-foot">
            <span><kbd>↑</kbd><kbd>↓</kbd> 选择</span>
            <span><kbd>↵</kbd> 打开</span>
            <span><kbd>Ctrl</kbd><kbd>K</kbd> 呼出 / 收起</span>
            <span class="sp"></span>
            <i>词条 · 用户 · 实时检索</i>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.cmdk-scrim { position: fixed; inset: 0; z-index: 110; display: flex; align-items: flex-start; justify-content: center; padding: 13vh 16px 16px; background: rgba(2, 5, 9, .55); backdrop-filter: blur(10px); }
.cmdk-box { width: min(620px, 100%); max-height: 72vh; display: flex; flex-direction: column; overflow: hidden; border-radius: 22px;
  background: linear-gradient(160deg, rgba(255, 255, 255, .1), rgba(255, 255, 255, .035)), #080E15; border: 1px solid rgba(255, 255, 255, .16);
  box-shadow: 0 50px 120px -30px rgba(0, 0, 0, .95), 0 0 80px -30px rgba(120, 220, 255, .35), inset 0 1px 0 rgba(255, 255, 255, .3); }
.cmdk-top { display: flex; align-items: center; gap: 11px; height: 56px; padding: 0 16px; border-bottom: 1px solid rgba(255, 255, 255, .08); flex: none; }
.cmdk-ic { color: #8CF4FF; flex: none; }
.cmdk-input { flex: 1; min-width: 0; height: 100%; border: 0; outline: 0; background: none; color: #F1F6FB; font-size: 15px; letter-spacing: .01em; }
.cmdk-input::placeholder { color: #64718A; }
.cmdk-busy { font-family: var(--mono); font-size: 9px; letter-spacing: .16em; color: #8CF4FF; animation: blink 1s ease-in-out infinite; }
kbd { font-family: var(--mono); font-size: 9px; letter-spacing: .06em; padding: 3px 6px; border-radius: 6px; border: 1px solid rgba(255, 255, 255, .12); background: rgba(255, 255, 255, .05); color: #64718A; line-height: 1; }
.cmdk-list { flex: 1; min-height: 0; overflow-y: auto; padding: 6px 8px 10px; }
.cmdk-group { padding: 10px 10px 6px; font-family: var(--mono); font-size: 9px; letter-spacing: .18em; color: #64718A; text-transform: uppercase; }
.cmdk-item { width: 100%; display: flex; align-items: center; gap: 11px; padding: 8px 10px; border-radius: 12px; text-align: left; color: #9EADBF; transition: background .14s, color .14s, box-shadow .14s; }
.cmdk-item.on { color: #F1F6FB; background: linear-gradient(90deg, rgba(140, 244, 255, .16), rgba(140, 244, 255, .04)); box-shadow: inset 0 0 0 1px rgba(140, 244, 255, .3); }
.cmdk-icon { width: 30px; height: 30px; border-radius: 9px; display: grid; place-items: center; flex: none; color: #9EADBF; border: 1px solid rgba(255, 255, 255, .09); background: rgba(255, 255, 255, .04); transition: .14s; }
.cmdk-item.on .cmdk-icon { color: #8CF4FF; border-color: rgba(140, 244, 255, .35); background: rgba(140, 244, 255, .1); }
.cmdk-main { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.cmdk-main b { font-size: 13px; font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.cmdk-main em { font-style: normal; font-family: var(--mono); font-size: 9.5px; color: #64718A; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.cmdk-ret { color: #8CF4FF; flex: none; }
.cmdk-foot { display: flex; align-items: center; gap: 14px; flex: none; padding: 10px 16px; border-top: 1px solid rgba(255, 255, 255, .08); font-size: 10.5px; color: #64718A; }
.cmdk-foot span { display: inline-flex; align-items: center; gap: 4px; }
.cmdk-foot .sp { flex: 1; }
.cmdk-foot i { font-style: normal; font-family: var(--mono); font-size: 9px; letter-spacing: .12em; white-space: nowrap; }
.cmdk-enter-active, .cmdk-leave-active { transition: opacity .18s ease; }
.cmdk-enter-active .cmdk-box { transition: transform .24s cubic-bezier(.22, .8, .24, 1), opacity .18s; }
.cmdk-enter-from, .cmdk-leave-to { opacity: 0; }
.cmdk-enter-from .cmdk-box { transform: translateY(-10px) scale(.98); opacity: 0; }
@keyframes blink { 50% { opacity: .35; } }
@media (max-width: 560px) {
  .cmdk-scrim { padding: 8vh 10px 10px; }
  .cmdk-foot span:nth-child(n+3) { display: none; }
}
</style>