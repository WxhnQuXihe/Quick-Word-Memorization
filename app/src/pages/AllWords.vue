<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { showToast } from 'vant'
import { ArrowLeft, ArrowRight } from 'lucide-vue-next'
import { getBookWord, listBookWords } from '../api/app'
import PhoneticText from '../components/PhoneticText.vue'

const route = useRoute()
const router = useRouter()
const bookId = Number(route.params.bookId)
const bookName = typeof route.query.name === 'string' ? route.query.name : '词书'
const rows = ref<any[]>([])
const total = ref(0)
const pageNo = ref(1)
const pageSize = 50
const loading = ref(true)
const keyword = ref('')
const showDetail = ref(false)
const detailLoading = ref(false)
const detail = ref<any>(null)
const selected = ref<any>(null)
let searchTimer: number | undefined

const pageCount = computed(() => Math.max(1, Math.ceil(total.value / pageSize)))
const currentSenses = computed(() => detail.value?.senses || [])
const allSenses = computed(() => detail.value?.allSenses || [])
const extraSenses = computed(() => allSenses.value.length > currentSenses.value.length)

async function load() {
  loading.value = true
  try {
    const res = await listBookWords(bookId, pageNo.value, pageSize, keyword.value.trim())
    rows.value = res.records || []
    total.value = res.total || 0
  } catch {
    showToast('单词加载失败')
  } finally {
    loading.value = false
  }
}

function search() {
  pageNo.value = 1
  load()
}

watch(keyword, () => {
  window.clearTimeout(searchTimer)
  searchTimer = window.setTimeout(search, 320)
})

function goPage(page: number) {
  if (page < 1 || page > pageCount.value) return
  pageNo.value = page
  load()
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

async function openDetail(item: any) {
  selected.value = item
  detail.value = null
  showDetail.value = true
  detailLoading.value = true
  try {
    detail.value = await getBookWord(bookId, item.id)
  } catch {
    showToast('释义加载失败')
    showDetail.value = false
  } finally {
    detailLoading.value = false
  }
}

function goBack() {
  if (window.history.length > 1) router.back()
  else router.push('/shelf')
}

onMounted(load)
onBeforeUnmount(() => window.clearTimeout(searchTimer))
</script>

<template>
  <div class="page all-words">
    <header class="words-head">
      <button type="button" class="back" aria-label="返回书架" @click="goBack">←</button>
      <div>
        <div class="eyebrow">SHORTHAND · WORD INDEX</div>
        <h1 class="serif">全部单词</h1>
        <p>{{ bookName }} · {{ total.toLocaleString() }} 个词条</p>
      </div>
    </header>

    <van-search v-model="keyword" class="word-search" placeholder="搜索单词或释义" shape="round" @search="search" @clear="search" />

    <div class="index-meta">
      <span>点击单词查看释义</span>
      <span v-if="total">{{ pageNo }} / {{ pageCount }}</span>
    </div>

    <div v-if="loading" class="card loading-card">正在翻目录…</div>
    <div v-else-if="!rows.length" class="card empty-card">
      <div class="empty-mark">词</div>
      <h2 class="serif">没有找到</h2>
      <p>换个关键词试试，或者回到书架换一本。</p>
    </div>
    <div v-else class="word-list">
      <button v-for="item in rows" :key="item.id" type="button" class="word-row" @click="openDetail(item)">
        <span class="word-main">
          <b class="serif">{{ item.word }}</b>
          <PhoneticText :uk="item.phoneticUk" :us="item.phoneticUs" small />
        </span>
        <span class="word-open">释义 <ArrowRight :size="14" :stroke-width="1.8" /></span>
      </button>
    </div>

    <div v-if="pageCount > 1" class="pager">
      <button type="button" :disabled="pageNo <= 1 || loading" @click="goPage(pageNo - 1)">‹ 上一页</button>
      <span>{{ pageNo }} / {{ pageCount }}</span>
      <button type="button" :disabled="pageNo >= pageCount || loading" @click="goPage(pageNo + 1)">下一页 ›</button>
    </div>

    <van-popup v-model:show="showDetail" position="bottom" round :style="{ maxHeight: '78vh' }">
      <div class="detail-panel">
        <div class="detail-head">
          <div>
            <div class="detail-kicker">WORD / {{ selected?.id }}</div>
            <h2 class="serif">{{ selected?.word }}</h2>
            <PhoneticText :uk="selected?.phoneticUk" :us="selected?.phoneticUs" />
          </div>
          <button type="button" class="detail-close" aria-label="关闭释义" @click="showDetail = false">关闭</button>
        </div>
        <div v-if="detailLoading" class="detail-loading">正在查释义…</div>
        <template v-else-if="detail">
          <div class="sense-section">
            <div class="sense-label">当前词书</div>
            <div v-for="(sense, index) in currentSenses" :key="`cur-${index}`" class="sense-line">
              <span class="sense-pos">{{ sense.pos }}</span>
              <span>{{ sense.meaning }}</span>
            </div>
            <div v-if="!currentSenses.length" class="sense-empty">暂无释义</div>
          </div>
          <div v-if="extraSenses" class="sense-section all-section">
            <div class="sense-label">全部释义</div>
            <div v-for="(sense, index) in allSenses" :key="`all-${index}`" class="sense-line">
              <span class="sense-pos">{{ sense.pos }}</span>
              <span>{{ sense.meaning }}</span>
            </div>
          </div>
        </template>
      </div>
    </van-popup>
  </div>
</template>

<style scoped>
.all-words { padding-top: 14px; }
.words-head { display: flex; gap: 12px; align-items: flex-start; padding: 14px 2px 18px; }
.back { width: 36px; height: 36px; border: 1px solid transparent; border-radius: 8px; background: transparent; color: var(--ink); font-size: 22px; cursor: pointer; flex: none; margin-top: 2px; transition: background .18s ease, border-color .18s ease; }
.back:hover { background: var(--surface-2); border-color: var(--line); }
.eyebrow { color: var(--muted); font-family: ui-monospace, monospace; font-size: 9px; letter-spacing: .12em; margin-bottom: 7px; }
.words-head h1 { margin: 0 0 4px; font-family: var(--font-sans); font-size: 30px; font-weight: 600; letter-spacing: -.05em; }
.words-head p { margin: 0; color: var(--accent); font-size: 11px; }
.word-search { padding: 0 0 12px; background: transparent; }
.word-search :deep(.van-search__content) { background: var(--surface); border: 1px solid var(--line); border-radius: 8px; }
.word-search :deep(.van-field__control) { color: var(--ink); }
.index-meta { display: flex; justify-content: space-between; padding: 0 2px 12px; color: var(--muted); font-family: ui-monospace, monospace; font-size: 9px; letter-spacing: .08em; }
.loading-card { color: var(--muted); font-size: 13px; }
.word-list { display: flex; flex-direction: column; border-top: 1px solid var(--line); }
.word-row { display: flex; align-items: center; justify-content: space-between; gap: 16px; width: 100%; border: 0; border-bottom: 1px solid var(--line); background: transparent; padding: 15px 2px; text-align: left; cursor: pointer; }
.word-row:hover .word-main b { color: var(--accent); }
.word-main { min-width: 0; }
.word-main b { display: block; font-family: var(--font-sans); font-size: 20px; font-weight: 600; line-height: 1.2; letter-spacing: -.02em; transition: color .18s; }
.word-open { flex: none; color: var(--muted); font-size: 11px; }
.word-open i { color: var(--accent); font-size: 18px; font-style: normal; margin-left: 4px; }
.empty-card { text-align: center; padding: 42px 20px; }
.empty-mark { width: 52px; height: 52px; border: 1px solid var(--line); border-radius: 50%; display: grid; place-items: center; margin: 0 auto 14px; color: var(--accent); font-family: var(--font-sans); font-size: 21px; font-weight: 600; }
.empty-card h2 { font-size: 23px; margin: 0 0 6px; font-weight: 500; }
.empty-card p { color: var(--muted); font-size: 12px; margin: 0; }
.pager { display: flex; align-items: center; justify-content: space-between; margin-top: 18px; padding: 8px 0 4px; color: var(--muted); font-family: ui-monospace, monospace; font-size: 10px; }
.pager button { border: 0; background: transparent; color: var(--accent); padding: 6px 0; font-size: 12px; cursor: pointer; }
.pager button:disabled { color: var(--muted); cursor: default; }
.detail-panel { padding: 24px 22px calc(26px + env(safe-area-inset-bottom)); }
.detail-head { display: flex; justify-content: space-between; gap: 16px; padding-bottom: 18px; border-bottom: 1px solid var(--line); }
.detail-kicker { color: var(--muted); font-family: ui-monospace, monospace; font-size: 9px; letter-spacing: .12em; }
.detail-head h2 { margin: 8px 0 4px; font-family: var(--font-sans); font-size: 32px; font-weight: 600; letter-spacing: -.045em; }
.detail-close { align-self: flex-start; border: 1px solid var(--line); border-radius: 999px; background: transparent; color: var(--muted); padding: 7px 12px; font-size: 10px; cursor: pointer; }
.detail-loading { padding: 30px 2px; color: var(--muted); font-size: 13px; }
.sense-section { padding-top: 21px; }
.sense-label { color: var(--accent); font-family: ui-monospace, monospace; font-size: 9px; letter-spacing: .12em; margin-bottom: 10px; }
.sense-line { display: flex; gap: 11px; padding: 8px 0; border-bottom: 1px solid var(--line); font-size: 14px; line-height: 1.7; }
.sense-pos { flex: none; min-width: 32px; color: var(--accent); font-family: var(--font-sans); font-style: italic; font-size: 12px; }
.sense-empty { color: var(--muted); font-size: 12px; }
.all-section { margin-top: 3px; }
@media (min-width: 900px) {
  .all-words { max-width: 780px; }
}
</style>
