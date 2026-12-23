<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { listFeedback, replyFeedback } from '../api/admin'
import { toast } from '../ui/toast'

const rows = ref<any[]>([])
const total = ref(0)
const loading = ref(false)
const statusFilter = ref<'all' | 'open' | 'done'>('all')
const current = ref<any>(null)
const reply = ref('')
const sending = ref(false)

const filteredRows = computed(() => rows.value)
const pendingCount = computed(() => rows.value.filter((r) => r.status !== 1).length)

async function load() {
  loading.value = true
  try {
    const status = statusFilter.value === 'all' ? undefined : statusFilter.value === 'open' ? 0 : 1
    const res = await listFeedback(1, 100, status)
    rows.value = res.records || []
    total.value = res.total || 0
    if (current.value) {
      const fresh = rows.value.find((r) => r.id === current.value.id)
      if (fresh) current.value = fresh
    }
  } finally {
    loading.value = false
  }
}

function setFilter(v: 'all' | 'open' | 'done') {
  statusFilter.value = v
  current.value = null
  load()
}

function open(row: any) {
  current.value = row
  reply.value = row.reply || ''
}

async function send() {
  if (!current.value) return
  if (!reply.value.trim()) return toast('请输入回复')
  sending.value = true
  try {
    await replyFeedback(current.value.id, reply.value.trim())
    toast('已回复')
    await load()
  } finally {
    sending.value = false
  }
}

function when(v: string | undefined) {
  return (v || '-').replace('T', ' ').slice(0, 16)
}

onMounted(load)
</script>

<template>
  <div class="page">
    <div class="view-head">
      <div>
        <div class="eyebrow">倾听 · FEEDBACK</div>
        <h2 class="page-title">反馈<em>Feedback</em></h2>
        <p class="page-sub">用户在 App 里递来的纸条。左边挑一条，右边读完、回一句。</p>
      </div>
      <div class="head-side">
        <span class="api-tag"><b>GET</b><span>/api/admin/feedback?pageNo&amp;pageSize&amp;status</span></span>
        <span class="api-tag"><b class="post">POST</b><span>/api/admin/feedback/{id}/reply</span></span>
      </div>
    </div>

    <div class="toolbar">
      <div class="chips">
        <button class="chip" :class="{ on: statusFilter === 'all' }" type="button" @click="setFilter('all')">全部</button>
        <button class="chip" :class="{ on: statusFilter === 'open' }" type="button" @click="setFilter('open')">待处理</button>
        <button class="chip" :class="{ on: statusFilter === 'done' }" type="button" @click="setFilter('done')">已回复</button>
      </div>
      <span class="sp" style="flex:1"></span>
      <span class="muted" style="font-size:11px">共 {{ total }} 条 · 本页待处理 {{ pendingCount }}</span>
    </div>

    <div class="feedback-grid">
      <section class="glass list-panel">
        <div class="panel-head"><h3>反馈列表</h3><span class="micro">FEEDBACK · {{ total }}</span></div>
        <div class="fb-list" :class="{ loading }">
          <button v-for="r in filteredRows" :key="r.id" class="fb-row" :class="{ sel: current?.id === r.id }" type="button" @click="open(r)">
            <span class="avatar">{{ (r.nickname || r.username || '?').slice(0, 1) }}</span>
            <span class="fb-main">
              <span class="fb-top"><b>{{ r.nickname || r.username || ('用户 #' + r.userId) }}</b><span class="muted">@{{ r.username || r.userId }}</span></span>
              <span class="fb-excerpt">{{ r.content }}</span>
              <span class="fb-meta">{{ when(r.createTime) }} · {{ r.status === 1 ? '已回复' : '待处理' }}</span>
            </span>
            <span class="tag" :class="r.status === 1 ? 'ok' : 'warn'"><i></i>{{ r.status === 1 ? '已回复' : '待处理' }}</span>
          </button>
          <div v-if="!filteredRows.length" class="empty">还没有反馈</div>
        </div>
      </section>

      <aside class="glass detail-panel">
        <template v-if="current">
          <div class="panel-head"><h3>反馈详情</h3><span class="micro">#{{ current.id }}</span></div>
          <div class="panel-body detail-body">
            <div class="detail-user">
              <span class="avatar">{{ (current.nickname || current.username || '?').slice(0, 1) }}</span>
              <div><b>{{ current.nickname || current.username || ('用户 #' + current.userId) }}</b><span class="muted">@{{ current.username || current.userId }} · {{ when(current.createTime) }}</span></div>
            </div>
            <p class="fb-content">{{ current.content }}</p>
            <p v-if="current.contact" class="muted detail-contact">联系方式：{{ current.contact }}</p>
            <div v-if="current.reply" class="old-reply"><span class="micro">上次回复 · {{ when(current.replyTime) }}</span><p>{{ current.reply }}</p></div>
            <form @submit.prevent="send">
              <div class="form-row"><label>回复 reply</label><textarea v-model="reply" class="field" rows="5" placeholder="写点回复…"></textarea></div>
              <div class="modal-foot" style="margin-top:12px;padding-top:12px">
                <span class="sp">回复后用户端「我的 → 意见反馈」可见</span>
                <button class="btn primary" type="submit" :disabled="sending">{{ sending ? '发送中…' : current.status === 1 ? '更新回复' : '发送回复' }}</button>
              </div>
            </form>
          </div>
        </template>
        <div v-else class="detail-empty">
          <div class="empty">← 从左边选一条反馈</div>
          <p class="muted">读完用户的原话，再回复。回复会出现在用户端「我的 → 意见反馈」。</p>
        </div>
      </aside>
    </div>
  </div>
</template>

<style scoped>
.feedback-grid { display: grid; grid-template-columns: minmax(0, 1.1fr) minmax(360px, .9fr); gap: 14px; align-items: start; }
.list-panel, .detail-panel { min-height: 480px; }
.fb-list { padding: 8px 8px 10px; display: flex; flex-direction: column; gap: 2px; }
.fb-row { display: flex; align-items: flex-start; gap: 11px; width: 100%; text-align: left; padding: 13px 14px; border-radius: 14px; border: 1px solid transparent; color: inherit; }
.fb-row:hover { background: rgba(255,255,255,.045); }
.fb-row.sel { background: rgba(140,244,255,.08); border-color: rgba(140,244,255,.28); }
.fb-main { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 4px; }
.fb-top { display: flex; align-items: baseline; gap: 7px; font-size: 12px; }
.fb-top b { font-weight: 500; }
.fb-top .muted { font-family: var(--mono); font-size: 9.5px; }
.fb-excerpt { color: var(--ink-2); font-size: 12px; overflow: hidden; text-overflow: ellipsis; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }
.fb-meta { font-family: var(--mono); font-size: 9.5px; color: var(--ink-3); }
.detail-body { display: flex; flex-direction: column; gap: 14px; }
.detail-user { display: flex; align-items: center; gap: 10px; }
.detail-user b { display: block; font-size: 13px; font-weight: 500; }
.detail-user .muted { font-family: var(--mono); font-size: 10px; }
.fb-content { font-size: 14px; line-height: 1.85; white-space: pre-wrap; color: var(--ink); }
.detail-contact { font-size: 11px; }
.old-reply { border-left: 2px solid rgba(140,244,255,.4); padding-left: 12px; }
.old-reply .micro { font-family: var(--mono); font-size: 9px; letter-spacing: .12em; color: var(--ink-3); }
.old-reply p { margin-top: 4px; font-size: 12px; color: var(--ink-2); white-space: pre-wrap; }
.detail-empty { padding: 60px 24px; text-align: center; }
.detail-empty .muted { font-size: 11px; margin-top: 8px; display: block; }
@media (max-width: 980px) {
  .feedback-grid { grid-template-columns: 1fr; }
  .list-panel, .detail-panel { min-height: 0; }
}
</style>
