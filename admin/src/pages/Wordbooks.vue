<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { clearWordbookWords, createWordbook, exportWordbook, listWordbooks, updateWordbook, updateWordbookStatus } from '../api/admin'
import BaseModal from '../components/BaseModal.vue'
import { confirmDialog } from '../ui/confirm'
import { toast } from '../ui/toast'

const rows = ref<any[]>([])
const loading = ref(false)
const exporting = ref<number | null>(null)
const dialog = ref(false)
const editing = ref<number | null>(null)
const filter = ref<'all' | 'on' | 'off'>('all')
const keyword = ref('')
const form = reactive({ code: '', name: '', description: '', cover: '', difficulty: 3, sort: 100, status: 0 })

const onCount = computed(() => rows.value.filter((r) => r.status === 1).length)
const offCount = computed(() => rows.value.length - onCount.value)
const filteredRows = computed(() => {
  const q = keyword.value.trim().toLowerCase()
  return rows.value.filter((r) => {
    const okStatus = filter.value === 'all' || (filter.value === 'on' ? r.status === 1 : r.status !== 1)
    const okText = !q || `${r.name || ''} ${r.code || ''} ${r.description || ''}`.toLowerCase().includes(q)
    return okStatus && okText
  })
})

async function load() {
  loading.value = true
  try {
    rows.value = await listWordbooks()
  } finally {
    loading.value = false
  }
}

function openCreate() {
  editing.value = null
  Object.assign(form, { code: '', name: '', description: '', cover: '', difficulty: 3, sort: 100, status: 0 })
  dialog.value = true
}

function openEdit(row: any) {
  editing.value = row.id
  Object.assign(form, {
    code: row.code,
    name: row.name,
    description: row.description || '',
    cover: row.cover || '',
    difficulty: row.difficulty || 3,
    sort: row.sort || 100,
    status: row.status || 0
  })
  dialog.value = true
}

async function save() {
  if (!form.code.trim() || !form.name.trim()) {
    toast('编码和名称必填')
    return
  }
  if (editing.value) await updateWordbook(editing.value, { ...form })
  else await createWordbook({ ...form })
  dialog.value = false
  toast('已保存')
  await load()
}

async function toggle(row: any) {
  await updateWordbookStatus(row.id, row.status === 1 ? 0 : 1)
  toast(row.status === 1 ? '已下架' : '已上架')
  await load()
}

async function exportBook(row: any) {
  if (exporting.value) return
  exporting.value = row.id
  try {
    const blob = await exportWordbook(row.id)
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `${row.name || row.code || 'wordbook'}.xlsx`
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
    toast('已导出')
  } finally {
    exporting.value = null
  }
}

async function clear(row: any) {
  const yes = await confirmDialog(
    `清空「${row.name}」后，这本书里的 ${row.wordCount || 0} 个单词关联会全部删除；单词本身若被其他词书使用不会删除。`,
    { title: '确认清空词书', confirmText: '确认清空', danger: true }
  )
  if (!yes) return
  await clearWordbookWords(row.id)
  toast('清空成功')
  await load()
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
        <div class="eyebrow">数据 · WORDBOOKS</div>
        <h2 class="page-title">词书<em>Wordbooks</em></h2>
        <p class="page-sub">每一本词书都是一条可被学习的产品线。上架、下架、清空词条与导出，都在这张表里。</p>
      </div>
      <div class="head-side">
        <span class="api-tag"><b>GET</b><span>/api/admin/wordbooks</span></span>
        <button class="btn primary" type="button" @click="openCreate">
          <svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14" /></svg>新建词书
        </button>
      </div>
    </div>

    <div class="toolbar">
      <div class="chips">
        <button class="chip" :class="{ on: filter === 'all' }" type="button" @click="filter = 'all'">全部 · {{ rows.length }}</button>
        <button class="chip" :class="{ on: filter === 'on' }" type="button" @click="filter = 'on'">已上架 · {{ onCount }}</button>
        <button class="chip" :class="{ on: filter === 'off' }" type="button" @click="filter = 'off'">已下架 · {{ offCount }}</button>
      </div>
      <div class="sp"></div>
      <div class="search">
        <svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
        <input v-model="keyword" type="text" placeholder="搜索词书名称 / 编码…" />
      </div>
    </div>

    <section class="glass">
      <div class="panel-head"><h3>词书列表</h3><span class="micro">WORDBOOKS · {{ filteredRows.length }}</span></div>
      <div class="tbl-wrap" style="margin-top:10px" :class="{ loading }">
        <table class="tbl">
          <thead><tr><th>词书</th><th>难度 1–10</th><th class="n">词数</th><th>状态</th><th class="n">更新</th><th class="n">操作</th></tr></thead>
          <tbody>
            <tr v-for="b in filteredRows" :key="b.id">
              <td>
                <div class="cell-main">
                  <div class="cover-tile">{{ (b.cover || b.name || '书').slice(0, 1) }}</div>
                  <div style="min-width:0">
                    <span class="cell-title">{{ b.name }}</span>
                    <span class="cell-sub">{{ b.code }}<template v-if="b.description"> · {{ b.description }}</template></span>
                  </div>
                </div>
              </td>
              <td><span class="diffs"><i v-for="n in 10" :key="n" :class="{ on: n <= (b.difficulty || 0) }"></i></span></td>
              <td class="n mono">{{ (b.wordCount || 0).toLocaleString() }}</td>
              <td><span class="tag" :class="b.status === 1 ? 'ok' : 'mut'"><i></i>{{ b.status === 1 ? '已上架' : '已下架' }}</span></td>
              <td class="n mono muted">{{ when(b.updateTime) }}</td>
              <td>
                <div class="row-actions">
                  <button class="icon-btn" title="编辑" type="button" @click="openEdit(b)"><svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16z" /><path d="m13.5 6.5 4 4" /></svg></button>
                  <button class="icon-btn" :title="b.status === 1 ? '下架' : '上架'" type="button" @click="toggle(b)">
                    <svg v-if="b.status === 1" viewBox="0 0 24 24"><path d="M12 5v14" /><path d="m7 14 5 5 5-5" /></svg>
                    <svg v-else viewBox="0 0 24 24"><path d="M12 19V5" /><path d="m7 10 5-5 5 5" /></svg>
                  </button>
                  <button class="icon-btn" title="导出 xlsx" type="button" :disabled="exporting === b.id" @click="exportBook(b)"><svg viewBox="0 0 24 24"><path d="M12 4v12" /><path d="m7 11 5 5 5-5" /><path d="M4 20h16" /></svg></button>
                  <button class="icon-btn danger" title="清空词条" type="button" @click="clear(b)"><svg viewBox="0 0 24 24"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" /></svg></button>
                </div>
              </td>
            </tr>
            <tr v-if="!filteredRows.length"><td colspan="6"><div class="empty">没有匹配的词书</div></td></tr>
          </tbody>
        </table>
      </div>
      <div class="tbl-foot">
        <span>共 {{ rows.length }} 本词书 · GET /api/admin/wordbooks</span>
        <div class="pager"><button disabled>‹</button><button class="on">1</button><button disabled>›</button></div>
      </div>
    </section>

    <BaseModal :open="dialog" :title="editing ? '编辑词书' : '新建词书'" wide @close="dialog = false">
      <template #sub>
        <span class="api-tag"><b v-if="editing">PUT</b><b v-else>POST</b><span>{{ editing ? `/api/admin/wordbooks/${editing}` : '/api/admin/wordbooks' }}</span></span>
      </template>
      <form @submit.prevent="save">
        <div class="form-grid">
          <div class="form-row"><label>词书编码 code</label><input v-model="form.code" class="field" :disabled="!!editing" placeholder="gaokao-3500" /></div>
          <div class="form-row"><label>词书名称 name</label><input v-model="form.name" class="field" placeholder="高考核心 3500" /></div>
        </div>
        <div class="form-row"><label>简介 description</label><textarea v-model="form.description" class="field" rows="2"></textarea></div>
        <div class="form-grid">
          <div class="form-row"><label>封面字 cover</label><input v-model="form.cover" class="field" maxlength="2" placeholder="高" /></div>
          <div class="form-row"><label>难度 difficulty · 1–10</label><input v-model.number="form.difficulty" class="field" type="number" min="1" max="10" /></div>
          <div class="form-row"><label>排序 sort</label><input v-model.number="form.sort" class="field" type="number" min="0" /></div>
          <div class="form-row"><label>状态 status</label><select v-model.number="form.status" class="field"><option :value="1">1 · 上架</option><option :value="0">0 · 下架</option></select></div>
        </div>
        <div class="form-note">字段与 WordbookSaveBo 一一对应：code / name / description / cover / difficulty / sort / status。</div>
        <div class="modal-foot">
          <span class="sp">写操作走真实接口</span>
          <button class="btn" type="button" @click="dialog = false">取消</button>
          <button class="btn primary" type="submit">保存修改</button>
        </div>
      </form>
    </BaseModal>
  </div>
</template>
