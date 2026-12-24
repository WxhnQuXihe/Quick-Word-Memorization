<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { createWord, deleteWord, listWords, updateWord, uploadWordAudio } from '../api/admin'
import BaseDrawer from '../components/BaseDrawer.vue'
import { confirmDialog } from '../ui/confirm'
import { toast } from '../ui/toast'

const route = useRoute()
const rows = ref<any[]>([])
const total = ref(0)
const pageNo = ref(1)
const pageSize = 20
const keyword = ref('')
const loading = ref(false)
const drawer = ref(false)
const editing = ref<number | null>(null)
const audioTarget = ref<any>(null)
const audioInput = ref<HTMLInputElement | null>(null)
const form = reactive({ word: '', phoneticUk: '', phoneticUs: '', pos: '', meaning: '', exampleEn: '', exampleCn: '' })

const pageCount = computed(() => Math.max(1, Math.ceil(total.value / pageSize)))
const editingRow = computed(() => rows.value.find((r) => r.id === editing.value) || null)

async function load() {
  loading.value = true
  try {
    const res = await listWords(pageNo.value, pageSize, keyword.value)
    rows.value = res.records || []
    total.value = res.total || 0
    if (!rows.value.length && pageNo.value > 1) {
      pageNo.value = Math.max(1, pageCount.value)
      await load()
    }
  } finally {
    loading.value = false
  }
}

function search() {
  pageNo.value = 1
  load()
}

function goPage(n: number) {
  if (n < 1 || n > pageCount.value || n === pageNo.value) return
  pageNo.value = n
  load()
}

function openCreate() {
  editing.value = null
  Object.assign(form, { word: '', phoneticUk: '', phoneticUs: '', pos: '', meaning: '', exampleEn: '', exampleCn: '' })
  drawer.value = true
}

function openEdit(row: any) {
  editing.value = row.id
  Object.assign(form, {
    word: row.word || '',
    phoneticUk: row.phoneticUk || '',
    phoneticUs: row.phoneticUs || '',
    pos: row.pos || '',
    meaning: row.meaning || '',
    exampleEn: row.exampleEn || '',
    exampleCn: row.exampleCn || ''
  })
  drawer.value = true
}

async function save() {
  if (!form.word.trim() || !form.meaning.trim()) {
    toast('单词和释义必填')
    return
  }
  if (editing.value) await updateWord(editing.value, { ...form })
  else await createWord({ ...form })
  drawer.value = false
  toast('已保存')
  await load()
}

async function remove(row: any) {
  const yes = await confirmDialog(`删除「${row.word}」？`, { title: '确认删除', confirmText: '删除', danger: true })
  if (!yes) return
  await deleteWord(row.id)
  toast('已删除')
  await load()
}

function pickAudio(row: any) {
  audioTarget.value = row
  audioInput.value?.click()
}

async function onAudioFile(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  const row = audioTarget.value
  if (!file || !row) return
  if (!/\.(mp3|wav)$/i.test(file.name)) {
    toast('只支持 MP3 或 WAV 文件')
    input.value = ''
    return
  }
  if (file.size > 5 * 1024 * 1024) {
    toast('音频文件不能超过 5MB')
    input.value = ''
    return
  }
  try {
    await uploadWordAudio(row.id, file)
    toast('音频已替换')
    await load()
  } finally {
    input.value = ''
    audioTarget.value = null
  }
}

function when(v: string | undefined) {
  return (v || '-').replace('T', ' ').slice(0, 16)
}

function meaningLines(w: any) {
  const lines = String(w?.meaning || '').split('\n')
  const pos = String(w?.pos || '').trim()
  if (pos && lines.length && lines[0].startsWith(pos)) lines[0] = lines[0].slice(pos.length).trimStart()
  return lines
}

/* ── 自定义发音播放器：单个 Audio 实例 + 波形条动画（替换原生 <audio controls>） ── */
const player = ref<HTMLAudioElement | null>(null)
const playingId = ref<number | null>(null)
const loadingId = ref<number | null>(null)

function toggleAudio(w: any) {
  const el = player.value
  if (!el || !w?.audioUrl) return
  if (playingId.value === w.id) {
    el.pause()
    return
  }
  el.pause()
  el.src = w.audioUrl
  try {
    el.currentTime = 0
  } catch {
    /* 新源尚未就绪时忽略 */
  }
  playingId.value = w.id
  loadingId.value = w.id
  el.play().catch(() => {
    if (loadingId.value === w.id) {
      playingId.value = null
      loadingId.value = null
      toast('音频播放失败')
    }
  })
}
function onAudioPlaying() {
  loadingId.value = null
}
function onAudioStop() {
  if (player.value?.paused) {
    playingId.value = null
    loadingId.value = null
  }
}
function onAudioError() {
  if (playingId.value != null || loadingId.value != null) {
    onAudioStop()
  }
}

/* 命令面板跳转：/words?kw=xxx */
function applyRouteKw() {
  if (route.name !== 'words') return false
  const kw = route.query.kw
  if (kw == null) return false
  keyword.value = String(kw)
  pageNo.value = 1
  return true
}
watch(
  () => route.query.kw,
  () => {
    if (applyRouteKw()) load()
  }
)

onMounted(() => {
  applyRouteKw()
  load()
})
onBeforeUnmount(() => player.value?.pause())
</script>

<template>
  <div class="page">
    <div class="view-head">
      <div>
        <div class="eyebrow">数据 · WORDS</div>
        <h2 class="page-title">词条<em>Words</em></h2>
        <p class="page-sub">单词的拼写、音标、释义、例句与发音音频。点任意一行打开编辑抽屉，改动即时可见。</p>
      </div>
      <div class="head-side">
        <span class="api-tag"><b>GET</b><span>/api/admin/words?pageNo&amp;pageSize&amp;keyword</span></span>
        <button class="btn primary" type="button" @click="openCreate">
          <svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14" /></svg>新增词条
        </button>
      </div>
    </div>

    <div class="toolbar">
      <div class="search" style="min-width:300px">
        <svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
        <input v-model="keyword" type="text" placeholder="搜索单词 / 释义…" @keyup.enter="search" />
      </div>
      <button class="btn" type="button" @click="search">搜索</button>
      <span class="sp"></span>
      <span class="muted" style="font-size:11px">共 {{ total.toLocaleString() }} 条 · 释义一行一个词性</span>
    </div>

    <section class="glass">
      <div class="panel-head"><h3>词条列表</h3><span class="micro">WORDS · {{ total.toLocaleString() }}</span></div>
      <div class="tbl-wrap" style="margin-top:10px" :class="{ loading: loading && rows.length > 0 }">
        <table class="tbl">
          <thead>
            <tr><th>单词</th><th>音标 UK / US</th><th>词性</th><th>释义</th><th>例句</th><th>音频</th><th class="n">更新</th><th class="n">操作</th></tr>
          </thead>
          <tbody>
            <template v-if="loading && !rows.length">
              <tr v-for="n in 6" :key="'sk' + n">
                <td><span class="skel" style="width:86px"></span></td>
                <td><span class="skel" style="width:78px;margin-bottom:5px"></span><br /><span class="skel" style="width:66px"></span></td>
                <td><span class="skel" style="width:26px"></span></td>
                <td><span class="skel" style="width:190px;margin-bottom:5px"></span><br /><span class="skel" style="width:140px"></span></td>
                <td><span class="skel" style="width:160px"></span></td>
                <td><span class="skel" style="width:96px;height:30px;border-radius:10px"></span></td>
                <td><span class="skel" style="width:68px"></span></td>
                <td></td>
              </tr>
            </template>
            <tr v-for="w in rows" :key="w.id" class="word-row" @click="openEdit(w)">
              <td><span class="cell-word">{{ w.word }}</span></td>
              <td class="mono"><div>{{ w.phoneticUk || '—' }}</div><div class="muted">{{ w.phoneticUs || '—' }}</div></td>
              <td class="mono">{{ w.pos || '—' }}</td>
              <td class="meaning-cell"><span v-for="(line, i) in meaningLines(w).slice(0, 3)" :key="i" class="meaning-line">{{ line }}</span><span v-if="meaningLines(w).length > 3" class="muted">…</span></td>
              <td class="example-cell">{{ w.exampleEn || '—' }}<span v-if="w.exampleCn" class="muted">{{ w.exampleCn }}</span></td>
              <td>
                <div class="aud-cell">
                  <button
                    v-if="w.audioUrl"
                    class="aud"
                    :class="{ on: playingId === w.id, loading: loadingId === w.id }"
                    type="button"
                    :title="playingId === w.id ? '暂停发音' : '播放发音'"
                    :aria-label="`播放 ${w.word} 发音`"
                    @click.stop="toggleAudio(w)"
                  >
                    <span class="aud-ico">
                      <svg v-if="playingId === w.id" viewBox="0 0 24 24"><rect x="6.5" y="5" width="3.6" height="14" rx="1.1" /><rect x="13.9" y="5" width="3.6" height="14" rx="1.1" /></svg>
                      <svg v-else viewBox="0 0 24 24"><path d="M8 5.2v13.6L19 12z" /></svg>
                    </span>
                    <span class="aud-bars" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>
                  </button>
                  <span v-else class="tag mut" style="height:22px">缺音频</span>
                  <button class="link-btn" type="button" @click.stop="pickAudio(w)">{{ w.audioUrl ? '替换' : '上传' }}</button>
                </div>
              </td>
              <td class="n mono muted">{{ when(w.updateTime) }}</td>
              <td>
                <div class="row-actions">
                  <button class="icon-btn" title="编辑" type="button" @click.stop="openEdit(w)"><svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16z" /><path d="m13.5 6.5 4 4" /></svg></button>
                  <button class="icon-btn danger" title="删除" type="button" @click.stop="remove(w)"><svg viewBox="0 0 24 24"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" /></svg></button>
                </div>
              </td>
            </tr>
            <tr v-if="!loading && !rows.length"><td colspan="8"><div class="empty">没有词条</div></td></tr>
          </tbody>
        </table>
      </div>
      <div class="tbl-foot">
        <span>第 {{ (pageNo - 1) * pageSize + 1 }}–{{ Math.min(pageNo * pageSize, total).toLocaleString() }} 条 · 共 {{ total.toLocaleString() }} 条 · GET /api/admin/words?pageNo={{ pageNo }}&amp;pageSize={{ pageSize }}</span>
        <div class="pager">
          <button :disabled="pageNo <= 1" @click="goPage(pageNo - 1)">‹</button>
          <button class="on">{{ pageNo }}</button>
          <button :disabled="pageNo >= pageCount" @click="goPage(pageNo + 1)">›</button>
        </div>
      </div>
    </section>

    <input ref="audioInput" type="file" accept=".mp3,.wav,audio/mpeg,audio/wav" hidden @change="onAudioFile" />
    <audio ref="player" preload="none" hidden @playing="onAudioPlaying" @pause="onAudioStop" @ended="onAudioStop" @error="onAudioError"></audio>

    <BaseDrawer :open="drawer" :title="editing ? '编辑词条' : '新增词条'" @close="drawer = false">
      <template #sub>
        <span class="api-tag"><b v-if="editing">PUT</b><b v-else>POST</b><span>{{ editing ? `/api/admin/words/${editing}` : '/api/admin/words' }}</span></span>
        <span v-if="editing" class="mono">#{{ editing }}</span>
      </template>
      <form @submit.prevent="save">
        <div class="form-row"><label>单词 word</label><input v-model="form.word" class="field" placeholder="abandon" /></div>
        <div class="form-grid">
          <div class="form-row"><label>英式音标 phoneticUk</label><input v-model="form.phoneticUk" class="field" placeholder="/əˈbændən/" /></div>
          <div class="form-row"><label>美式音标 phoneticUs</label><input v-model="form.phoneticUs" class="field" placeholder="/əˈbændən/" /></div>
        </div>
        <div class="form-row"><label>词性 pos</label><input v-model="form.pos" class="field" placeholder="v." /></div>
        <div class="form-row"><label>释义 meaning（一行一个词性）</label><textarea v-model="form.meaning" class="field" rows="6" placeholder="v. 放弃；遗弃&#10;n. 放任；狂热"></textarea></div>
        <div class="form-row"><label>英文例句 exampleEn</label><textarea v-model="form.exampleEn" class="field" rows="2"></textarea></div>
        <div class="form-row"><label>例句翻译 exampleCn</label><textarea v-model="form.exampleCn" class="field" rows="2"></textarea></div>

        <div v-if="editing" class="d-sec">
          <div class="lbl">音频 · POST /api/admin/words/{{ editing }}/audio</div>
          <div class="row">
            <button
              v-if="editingRow?.audioUrl"
              class="aud big"
              :class="{ on: playingId === editingRow.id, loading: loadingId === editingRow.id }"
              type="button"
              @click.stop="toggleAudio(editingRow)"
            >
              <span class="aud-ico">
                <svg v-if="playingId === editingRow.id" viewBox="0 0 24 24"><rect x="6.5" y="5" width="3.6" height="14" rx="1.1" /><rect x="13.9" y="5" width="3.6" height="14" rx="1.1" /></svg>
                <svg v-else viewBox="0 0 24 24"><path d="M8 5.2v13.6L19 12z" /></svg>
              </span>
              <span class="aud-bars" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>
              <span class="aud-txt">{{ playingId === editingRow.id ? '暂停' : '试听发音' }}</span>
            </button>
            <span v-else class="tag mut">暂无音频</span>
            <button class="btn sm" type="button" @click="pickAudio(editingRow)">上传 / 替换音频</button>
            <span class="muted" style="font-size:10px">MP3 / WAV · ≤5MB</span>
          </div>
        </div>

        <div class="modal-foot">
          <span class="sp">WordSaveBo 字段完整对齐</span>
          <button class="btn" type="button" @click="drawer = false">取消</button>
          <button class="btn primary" type="submit">保存修改</button>
        </div>
      </form>
    </BaseDrawer>
  </div>
</template>

<style scoped>
.meaning-cell { white-space: normal; min-width: 240px; max-width: 420px; line-height: 1.55; }
.word-row { cursor: pointer; }
.meaning-line { display: block; }
.example-cell { white-space: normal; min-width: 220px; max-width: 380px; line-height: 1.45; font-size: 11.5px; }
.example-cell .muted { display: block; font-size: 10.5px; }
.aud-cell { display: flex; align-items: center; gap: 8px; }
.aud { display: inline-flex; align-items: center; gap: 7px; height: 30px; padding: 0 9px; border-radius: 10px; color: #CFFAFF;
  border: 1px solid rgba(140, 244, 255, .24); background: linear-gradient(160deg, rgba(140, 244, 255, .14), rgba(140, 244, 255, .03));
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, .2); transition: border-color .2s, box-shadow .2s, background .2s, color .2s; }
.aud:hover { border-color: rgba(140, 244, 255, .55); box-shadow: 0 0 18px -6px rgba(140, 244, 255, .75), inset 0 1px 0 rgba(255, 255, 255, .3); }
.aud-ico { width: 15px; height: 15px; display: grid; place-items: center; flex: none; }
.aud-ico svg { width: 12px; height: 12px; fill: currentColor; stroke: none; display: block; }
.aud-bars { display: inline-flex; align-items: center; gap: 2px; height: 14px; }
.aud-bars i { width: 2px; height: 14px; border-radius: 2px; background: currentColor; opacity: .5; transform-origin: center; transform: scaleY(.4); }
.aud-bars i:nth-child(1) { transform: scaleY(.35); }
.aud-bars i:nth-child(2) { transform: scaleY(.75); }
.aud-bars i:nth-child(3) { transform: scaleY(.5); }
.aud-bars i:nth-child(4) { transform: scaleY(.9); }
.aud-bars i:nth-child(5) { transform: scaleY(.45); }
.aud.on { color: #04131A; border-color: rgba(160, 245, 255, .7); background: linear-gradient(180deg, #C9FBFF, #7FE8F5);
  box-shadow: 0 0 22px -6px rgba(120, 230, 255, .85), inset 0 1px 0 rgba(255, 255, 255, .7); }
.aud.on .aud-bars i { opacity: .9; animation: eq .62s ease-in-out infinite alternate; }
.aud.on .aud-bars i:nth-child(1) { animation-duration: .52s; }
.aud.on .aud-bars i:nth-child(2) { animation-duration: .74s; }
.aud.on .aud-bars i:nth-child(3) { animation-duration: .46s; }
.aud.on .aud-bars i:nth-child(4) { animation-duration: .82s; }
.aud.on .aud-bars i:nth-child(5) { animation-duration: .6s; }
.aud.loading .aud-ico { animation: audPulse .7s ease-in-out infinite; }
.aud.big { height: 36px; padding: 0 13px; font-size: 12px; border-radius: 11px; gap: 8px; }
.aud-txt { letter-spacing: .02em; white-space: nowrap; }
@keyframes eq { from { transform: scaleY(.18); } to { transform: scaleY(1); } }
@keyframes audPulse { 50% { opacity: .35; transform: scale(.86); } }
.link-btn { padding: 0; }
</style>
