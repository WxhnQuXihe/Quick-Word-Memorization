<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { createAnnouncement, deleteAnnouncement, listAnnouncements, updateAnnouncement, updateAnnouncementStatus } from '../api/admin'
import BaseModal from '../components/BaseModal.vue'
import { confirmDialog } from '../ui/confirm'
import { toast } from '../ui/toast'

const rows = ref<any[]>([])
const total = ref(0)
const loading = ref(false)
const filter = ref<'all' | 'on' | 'off'>('all')
const dialog = ref(false)
const editing = ref<number | null>(null)
const form = reactive({ title: '', content: '', status: 0 })

const filteredRows = computed(() => {
  if (filter.value === 'all') return rows.value
  return rows.value.filter((a) => (filter.value === 'on' ? a.status === 1 : a.status !== 1))
})

async function load() {
  loading.value = true
  try {
    const res = await listAnnouncements(1, 100)
    rows.value = res.records || []
    total.value = res.total || 0
  } finally {
    loading.value = false
  }
}

function openCreate() {
  editing.value = null
  Object.assign(form, { title: '', content: '', status: 0 })
  dialog.value = true
}

function openEdit(row: any) {
  editing.value = row.id
  Object.assign(form, { title: row.title, content: row.content, status: row.status })
  dialog.value = true
}

async function save() {
  if (!form.title.trim() || !form.content.trim()) return toast('标题和内容必填')
  if (editing.value) await updateAnnouncement(editing.value, { ...form })
  else await createAnnouncement({ ...form })
  dialog.value = false
  toast('已保存')
  await load()
}

async function toggle(row: any) {
  await updateAnnouncementStatus(row.id, row.status === 1 ? 0 : 1)
  toast(row.status === 1 ? '已下线' : '已发布')
  await load()
}

async function remove(row: any) {
  const yes = await confirmDialog(`删除公告「${row.title}」？`, { title: '确认删除', confirmText: '删除', danger: true })
  if (!yes) return
  await deleteAnnouncement(row.id)
  toast('删除成功')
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
        <div class="eyebrow">发声 · ANNOUNCEMENTS</div>
        <h2 class="page-title">公告<em>Announcements</em></h2>
        <p class="page-sub">写给所有学习者的话。草稿可以先放着，想好了再发布；已发布的也能随时撤回或改写。</p>
      </div>
      <div class="head-side">
        <span class="api-tag"><b>GET</b><span>/api/admin/announcements</span></span>
        <button class="btn primary" type="button" @click="openCreate"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14" /></svg>新建公告</button>
      </div>
    </div>

    <div class="toolbar">
      <div class="chips">
        <button class="chip" :class="{ on: filter === 'all' }" type="button" @click="filter = 'all'">全部 · {{ total }}</button>
        <button class="chip" :class="{ on: filter === 'on' }" type="button" @click="filter = 'on'">已发布</button>
        <button class="chip" :class="{ on: filter === 'off' }" type="button" @click="filter = 'off'">草稿</button>
      </div>
      <span class="sp" style="flex:1"></span>
      <span class="muted" style="font-size:11px">用户端首页会展示已发布公告</span>
    </div>

    <section class="glass">
      <div class="panel-head"><h3>公告列表</h3><span class="micro">ANNOUNCEMENTS · {{ total }}</span></div>
      <div class="tbl-wrap" style="margin-top:10px" :class="{ loading }">
        <table class="tbl">
          <thead><tr><th>公告</th><th>状态</th><th>发布时间</th><th>更新时间</th><th class="n">操作</th></tr></thead>
          <tbody>
            <tr v-for="a in filteredRows" :key="a.id">
              <td class="ann-cell">
                <span class="cell-title">{{ a.title }}</span>
                <span class="cell-sub">{{ (a.content || '').replace(/\s+/g, ' ').slice(0, 80) }}</span>
              </td>
              <td><span class="tag" :class="a.status === 1 ? 'ok' : 'mut'"><i></i>{{ a.status === 1 ? '已发布' : '草稿' }}</span></td>
              <td class="mono muted">{{ when(a.publishTime) }}</td>
              <td class="mono muted">{{ when(a.updateTime) }}</td>
              <td>
                <div class="row-actions">
                  <button class="link-btn" type="button" @click="openEdit(a)">编辑</button>
                  <button class="link-btn" type="button" @click="toggle(a)">{{ a.status === 1 ? '下线' : '发布' }}</button>
                  <button class="link-btn" style="color:#FFB3BC" type="button" @click="remove(a)">删除</button>
                </div>
              </td>
            </tr>
            <tr v-if="!filteredRows.length"><td colspan="5"><div class="empty">还没有公告</div></td></tr>
          </tbody>
        </table>
      </div>
      <div class="tbl-foot">
        <span>共 {{ total }} 条 · GET /api/admin/announcements?pageNo=1&amp;pageSize=100</span>
        <div class="pager"><button disabled>‹</button><button class="on">1</button><button disabled>›</button></div>
      </div>
    </section>

    <BaseModal :open="dialog" :title="editing ? `编辑公告 #${editing}` : '新建公告'" wide @close="dialog = false">
      <template #sub><span class="api-tag"><b v-if="editing">PUT</b><b v-else class="post">POST</b><span>{{ editing ? `/api/admin/announcements/${editing}` : '/api/admin/announcements' }}</span></span></template>
      <form @submit.prevent="save">
        <div class="form-row">
          <label>标题 title · {{ form.title.length }}/200</label>
          <input v-model="form.title" class="field" maxlength="200" placeholder="公告标题" />
        </div>
        <div class="form-row">
          <label>正文 content · {{ form.content.length }}/2000 · 纯文本</label>
          <textarea v-model="form.content" class="field" rows="10" maxlength="2000" placeholder="写给学习者们的话…"></textarea>
        </div>
        <div class="form-grid">
          <div class="form-row">
            <label>状态 status</label>
            <select v-model.number="form.status" class="field"><option :value="1">1 · 已发布</option><option :value="0">0 · 草稿</option></select>
          </div>
          <div class="form-note" style="align-self:end">已发布：App 首页公告条与「我的」页面可见。内容支持纯文本分段。</div>
        </div>
        <div class="modal-foot"><span class="sp">AnnouncementBo · title / content / status</span><button class="btn" type="button" @click="dialog = false">取消</button><button class="btn primary" type="submit">保存公告</button></div>
      </form>
    </BaseModal>
  </div>
</template>

<style scoped>
.ann-cell { white-space: normal; min-width: 320px; max-width: 640px; }
.ann-cell .cell-sub { white-space: normal; line-height: 1.5; margin-top: 4px; }
</style>
