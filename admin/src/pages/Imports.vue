<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { importWordbook, listImports, listWordbooks } from '../api/admin'
import { toast } from '../ui/toast'

const books = ref<any[]>([])
const bookId = ref<number | null>(null)
const logs = ref<any[]>([])
const total = ref(0)
const pageNo = ref(1)
const pageSize = 10
const loading = ref(false)
const importing = ref(false)
const result = ref<any>(null)
const file = ref<File | null>(null)
const fileInput = ref<HTMLInputElement | null>(null)
const dragOver = ref(false)

const pageCount = computed(() => Math.max(1, Math.ceil(total.value / pageSize)))
const bookName = (id: number) => books.value.find((b) => b.id === id)?.name || `词书 #${id}`

async function load() {
  loading.value = true
  try {
    books.value = await listWordbooks()
    if (!bookId.value && books.value.length) bookId.value = books.value[0].id
    const res = await listImports(pageNo.value, pageSize)
    logs.value = res.records || []
    total.value = res.total || 0
  } finally {
    loading.value = false
  }
}

function pick() {
  fileInput.value?.click()
}

function acceptFile(f: File | undefined | null) {
  if (!f) return
  if (!/\.(xlsx|xls|csv)$/i.test(f.name)) {
    toast('只支持 .xlsx / .xls / .csv 文件')
    return
  }
  if (f.size > 12 * 1024 * 1024) {
    toast('文件不能超过 12MB')
    return
  }
  file.value = f
  result.value = null
}

function onFile(e: Event) {
  const input = e.target as HTMLInputElement
  acceptFile(input.files?.[0])
  input.value = ''
}

function onDrop(e: DragEvent) {
  dragOver.value = false
  acceptFile(e.dataTransfer?.files?.[0])
}

async function startImport() {
  if (!bookId.value) return toast('请选择目标词书')
  if (!file.value) return toast('请先选择词表文件')
  importing.value = true
  try {
    result.value = await importWordbook(bookId.value, file.value)
    toast(`导入完成：成功 ${result.value.successRows}，失败 ${result.value.failRows}`)
    await load()
  } finally {
    importing.value = false
  }
}

function downloadTemplate() {
  const rows = [
    ['序号', '单词', '英式音标', '美式音标', '释义', '英文例句', '例句翻译'],
    ['1', 'abandon', '/əˈbændən/', '/əˈbændən/', 'v. 放弃；遗弃', 'He abandoned his car in the snow.', '他把车遗弃在了雪地里。']
  ]
  const csv = '\uFEFF' + rows.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(',')).join('\r\n')
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = 'shorthand-import-template.csv'
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
  toast('模板已下载 · 按现行 7 列格式')
}

function statusText(s: number) {
  return s === 1 ? '完成' : s === 2 ? '部分失败' : '失败'
}

function statusClass(s: number) {
  return s === 1 ? 'ok' : s === 2 ? 'warn' : 'bad'
}

function when(v: string | undefined) {
  return (v || '-').replace('T', ' ').slice(0, 16)
}

async function goPage(n: number) {
  if (n < 1 || n > pageCount.value || n === pageNo.value) return
  pageNo.value = n
  await load()
}

onMounted(load)
</script>

<template>
  <div class="page">
    <div class="view-head">
      <div>
        <div class="eyebrow">流水线 · IMPORTS</div>
        <h2 class="page-title">导入<em>Imports</em></h2>
        <p class="page-sub">把 Excel / CSV 词表灌进某一本词书。逐行校验，失败的行会给出错误清单。</p>
      </div>
      <div class="head-side">
        <span class="api-tag"><b class="post">POST</b><span>/api/admin/import/wordbook?wordbookId</span></span>
        <span class="api-tag"><b>GET</b><span>/api/admin/import/logs</span></span>
      </div>
    </div>

    <section class="glass upload-panel">
      <div class="panel-head"><h3>上传并导入</h3><span class="micro">UPLOAD</span></div>
      <div class="panel-body upload-grid">
        <div>
          <div class="form-row">
            <label>目标词书 wordbookId</label>
            <select v-model.number="bookId" class="field">
              <option v-for="b in books" :key="b.id" :value="b.id">{{ b.name }} · 当前 {{ (b.wordCount || 0).toLocaleString() }} 词</option>
            </select>
          </div>
          <div
            class="drop"
            :class="{ over: dragOver, busy: importing }"
            role="button"
            tabindex="0"
            @click="pick"
            @keydown.enter="pick"
            @dragover.prevent="dragOver = true"
            @dragleave="dragOver = false"
            @drop.prevent="onDrop"
          >
            <div class="drop-icon"><svg viewBox="0 0 24 24"><path d="M12 16V4" /><path d="m7 9 5-5 5 5" /><path d="M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3" /></svg></div>
            <b>{{ file ? file.name : '拖拽词表到此处 · 或点击选择文件' }}</b>
            <span>{{ file ? `${(file.size / 1024).toFixed(1)} KB · 已选择，点右侧开始导入` : '支持 .xlsx / .xls / .csv · 单文件 ≤ 12 MB' }}</span>
            <input ref="fileInput" type="file" accept=".xlsx,.xls,.csv" hidden @change="onFile" />
          </div>
          <div class="row upload-actions">
            <button class="btn primary" type="button" :disabled="!file || importing" @click="startImport">
              {{ importing ? '正在导入…' : '开始导入' }}
            </button>
            <button class="btn sm" type="button" @click="downloadTemplate">下载导入模板</button>
            <span class="muted">模板为前端生成 · 现行 7 列格式</span>
          </div>
          <div class="form-note">标准 7 列：序号 / 单词 / 英式音标 / 美式音标 / 释义 / 英文例句 / 例句翻译。释义一行一个词性，行首必须带词性。</div>
        </div>
        <aside class="import-side">
          <span class="micro">当前词书</span>
          <b>{{ bookId ? bookName(bookId) : '—' }}</b>
          <span class="muted">导入是串行事务，不要并发发起同一本书的导入。</span>
          <span class="muted">接口超时已设 300s。</span>
        </aside>
      </div>
    </section>

    <section v-if="result" class="glass result-card">
      <div class="panel-head"><h3>本次导入结果</h3><span class="micro">IMPORT RESULT</span></div>
      <div class="panel-body result-body">
        <div class="result-stat"><span>总行数</span><b>{{ result.totalRows }}</b></div>
        <div class="result-stat"><span>成功</span><b class="ok">{{ result.successRows }}</b></div>
        <div class="result-stat"><span>失败</span><b class="bad">{{ result.failRows }}</b></div>
        <div v-if="result.errors?.length" class="result-errors">
          <div v-for="(e, i) in result.errors" :key="i">{{ e }}</div>
        </div>
      </div>
    </section>

    <section class="glass">
      <div class="panel-head"><h3>导入日志</h3><span class="micro">IMPORT LOGS · {{ total }}</span></div>
      <div class="tbl-wrap" style="margin-top:10px" :class="{ loading }">
        <table class="tbl">
          <thead><tr><th>文件</th><th>词书</th><th>导入结果 · 成功 / 总行数</th><th>状态</th><th>时间</th><th class="n">失败</th></tr></thead>
          <tbody>
            <tr v-for="l in logs" :key="l.id">
              <td class="mono">{{ l.fileName }}</td>
              <td>{{ bookName(l.wordbookId) }}</td>
              <td class="mono">{{ l.successRows }} / {{ l.totalRows }}</td>
              <td><span class="tag" :class="statusClass(l.status)"><i></i>{{ statusText(l.status) }}</span></td>
              <td class="mono muted">{{ when(l.createTime) }}</td>
              <td class="n mono" :class="{ bad: l.failRows }">{{ l.failRows }}</td>
            </tr>
            <tr v-if="!logs.length"><td colspan="6"><div class="empty">还没有导入记录</div></td></tr>
          </tbody>
        </table>
      </div>
      <div class="tbl-foot">
        <span>第 {{ (pageNo - 1) * pageSize + 1 }}–{{ Math.min(pageNo * pageSize, total) }} 条 · 共 {{ total }} 条 · GET /api/admin/import/logs?pageNo={{ pageNo }}&amp;pageSize={{ pageSize }}</span>
        <div class="pager">
          <button :disabled="pageNo <= 1" @click="goPage(pageNo - 1)">‹</button>
          <button class="on">{{ pageNo }}</button>
          <button :disabled="pageNo >= pageCount" @click="goPage(pageNo + 1)">›</button>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.upload-grid { display: grid; grid-template-columns: minmax(0, 1fr) 220px; gap: 22px; align-items: start; }
.drop { border: 1px dashed rgba(140,244,255,.3); border-radius: 16px; background: rgba(140,244,255,.035); padding: 24px 20px; text-align: center; cursor: pointer; transition: .2s; }
.drop:hover, .drop.over { border-color: rgba(140,244,255,.7); background: rgba(140,244,255,.08); }
.drop.busy { opacity: .6; pointer-events: none; }
.drop-icon { width: 40px; height: 40px; border-radius: 12px; border: 1px solid var(--line); display: grid; place-items: center; margin: 0 auto 10px; color: var(--cyan); }
.drop-icon svg { width: 18px; height: 18px; fill: none; stroke: currentColor; stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; }
.drop b { display: block; font-size: 13px; margin-bottom: 4px; }
.drop span { display: block; font-size: 10.5px; color: var(--ink-3); }
.upload-actions { margin: 12px 0; }
.upload-actions .muted { font-size: 10.5px; }
.import-side { padding: 14px 0 0 18px; border-left: 1px solid var(--line-2); display: flex; flex-direction: column; gap: 8px; }
.import-side .micro { font-family: var(--mono); font-size: 9px; letter-spacing: .14em; color: var(--ink-3); }
.import-side b { font-size: 14px; font-weight: 500; }
.import-side .muted { font-size: 10.5px; line-height: 1.6; }
.result-body { display: flex; gap: 28px; align-items: flex-start; flex-wrap: wrap; }
.result-stat span { display: block; font-family: var(--mono); font-size: 9px; letter-spacing: .12em; color: var(--ink-3); margin-bottom: 4px; }
.result-stat b { font-size: 24px; font-weight: 300; }
.result-errors { flex: 1; min-width: 260px; max-height: 120px; overflow: auto; font-size: 10.5px; color: #FFD3A1; line-height: 1.6; }
@media (max-width: 900px) {
  .upload-grid { grid-template-columns: 1fr; }
  .import-side { border-left: 0; border-top: 1px solid var(--line-2); padding: 14px 0 0; }
}
</style>
