<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { createUser, deleteUser, listUsers, resetPassword, updateUserStatus } from '../api/admin'
import BaseModal from '../components/BaseModal.vue'
import { confirmDialog } from '../ui/confirm'
import { toast } from '../ui/toast'

const rows = ref<any[]>([])
const total = ref(0)
const loading = ref(false)
const route = useRoute()
const keyword = ref('')
const pageNo = ref(1)
const pageSize = 20
const filter = ref<'all' | 'on' | 'off'>('all')
const dialog = ref(false)
const form = reactive({ username: '', password: '', nickname: '' })
const resetTarget = ref<any>(null)
const resetPwd = ref('')

const pageCount = computed(() => Math.max(1, Math.ceil(total.value / pageSize)))
const filteredRows = computed(() => {
  if (filter.value === 'all') return rows.value
  return rows.value.filter((u) => (filter.value === 'on' ? u.status === 1 : u.status !== 1))
})

async function load() {
  loading.value = true
  try {
    const res = await listUsers(pageNo.value, pageSize, keyword.value)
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

async function submitCreate() {
  if (!form.username.trim() || form.password.length < 6) {
    toast('用户名必填，密码至少 6 位')
    return
  }
  await createUser({ ...form })
  toast('用户已创建')
  dialog.value = false
  form.username = ''
  form.password = ''
  form.nickname = ''
  await load()
}

function openReset(row: any) {
  resetTarget.value = row
  resetPwd.value = ''
}

async function submitReset() {
  const pwd = resetPwd.value
  if (pwd.length < 6 || pwd.length > 32) {
    toast('密码长度 6–32 位')
    return
  }
  await resetPassword(resetTarget.value.id, pwd)
  toast('密码已重置')
  resetTarget.value = null
}

async function toggle(row: any) {
  const next = row.status === 1 ? 0 : 1
  await updateUserStatus(row.id, next)
  row.status = next
  toast(next === 1 ? '已启用' : '已禁用')
}

async function remove(row: any) {
  const yes = await confirmDialog(
    `删除「${row.username}」后，学习记录、收藏、熟词本和反馈都会清空，且不可恢复。`,
    { title: '确认删除用户', confirmText: '确认删除', danger: true }
  )
  if (!yes) return
  await deleteUser(row.id)
  toast('删除成功')
  await load()
}

function when(v: string | undefined) {
  return (v || '-').replace('T', ' ').slice(0, 16)
}

function applyRouteKw() {
  if (route.name !== 'users') return false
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
</script>

<template>
  <div class="page">
    <div class="view-head">
      <div>
        <div class="eyebrow">成员 · USERS</div>
        <h2 class="page-title">用户<em>Users</em></h2>
        <p class="page-sub">背单词的人。支持新建账号、重置密码、禁用启用与删除；不开放注册。</p>
      </div>
      <div class="head-side">
        <span class="api-tag"><b>GET</b><span>/api/admin/users?pageNo&amp;pageSize&amp;keyword</span></span>
        <button class="btn primary" type="button" @click="dialog = true">
          <svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14" /></svg>新建用户
        </button>
      </div>
    </div>

    <div class="toolbar">
      <div class="chips">
        <button class="chip" :class="{ on: filter === 'all' }" type="button" @click="filter = 'all'">全部 · {{ total }}</button>
        <button class="chip" :class="{ on: filter === 'on' }" type="button" @click="filter = 'on'">正常</button>
        <button class="chip" :class="{ on: filter === 'off' }" type="button" @click="filter = 'off'">已禁用</button>
      </div>
      <span class="sp" style="flex:1"></span>
      <div class="search">
        <svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
        <input v-model="keyword" type="text" placeholder="搜索用户名 / 昵称…" @keyup.enter="search" />
      </div>
      <button class="btn" type="button" @click="search">搜索</button>
    </div>

    <section class="glass">
      <div class="panel-head"><h3>用户列表</h3><span class="micro">USERS · {{ total }}</span></div>
      <div class="tbl-wrap" style="margin-top:10px" :class="{ loading }">
        <table class="tbl">
          <thead><tr><th>用户</th><th>状态</th><th>注册时间</th><th>最近登录</th><th class="n">操作</th></tr></thead>
          <tbody>
            <tr v-for="u in filteredRows" :key="u.id">
              <td>
                <div class="cell-main">
                  <div class="avatar">{{ (u.nickname || u.username || '?').slice(0, 1) }}</div>
                  <div><span class="cell-title">{{ u.nickname || u.username }}</span><span class="cell-sub">@{{ u.username }} · id {{ u.id }}</span></div>
                </div>
              </td>
              <td><span class="tag" :class="u.status === 1 ? 'ok' : 'mut'"><i></i>{{ u.status === 1 ? '正常' : '已禁用' }}</span></td>
              <td class="mono muted">{{ when(u.createTime) }}</td>
              <td class="mono muted">{{ when(u.lastLoginTime) }}</td>
              <td>
                <div class="row-actions">
                  <button class="link-btn" type="button" @click="openReset(u)">重置密码</button>
                  <button class="link-btn" type="button" @click="toggle(u)">{{ u.status === 1 ? '禁用' : '启用' }}</button>
                  <button class="link-btn" style="color:#FFB3BC" type="button" @click="remove(u)">删除</button>
                </div>
              </td>
            </tr>
            <tr v-if="!filteredRows.length"><td colspan="5"><div class="empty">没有匹配的用户</div></td></tr>
          </tbody>
        </table>
      </div>
      <div class="tbl-foot">
        <span>第 {{ total ? (pageNo - 1) * pageSize + 1 : 0 }}–{{ Math.min(pageNo * pageSize, total) }} 条 · 共 {{ total }} 个用户 · GET /api/admin/users?pageNo={{ pageNo }}&amp;pageSize={{ pageSize }}</span>
        <div class="pager">
          <button :disabled="pageNo <= 1" @click="goPage(pageNo - 1)">‹</button>
          <button class="on">{{ pageNo }}</button>
          <button :disabled="pageNo >= pageCount" @click="goPage(pageNo + 1)">›</button>
        </div>
      </div>
    </section>

    <BaseModal :open="dialog" title="新建用户" @close="dialog = false">
      <template #sub><span class="api-tag"><b class="post">POST</b><span>/api/admin/users</span></span><span>CreateUserBo · username / password / nickname</span></template>
      <form @submit.prevent="submitCreate">
        <div class="form-row"><label>用户名 username</label><input v-model="form.username" class="field" placeholder="登录账号" autocomplete="off" /></div>
        <div class="form-row"><label>昵称 nickname</label><input v-model="form.nickname" class="field" placeholder="显示名称，可空" /></div>
        <div class="form-row"><label>初始密码 password</label><input v-model="form.password" class="field" type="password" placeholder="至少 6 位" autocomplete="new-password" /></div>
        <div class="form-note">密码以 BCrypt 存储；创建后可在列表里随时重置。</div>
        <div class="modal-foot"><span class="sp">写入真实数据库</span><button class="btn" type="button" @click="dialog = false">取消</button><button class="btn primary" type="submit">创建用户</button></div>
      </form>
    </BaseModal>

    <BaseModal :open="!!resetTarget" title="重置密码" @close="resetTarget = null">
      <template #sub><span class="api-tag"><b class="post">POST</b><span>/api/admin/users/{{ resetTarget?.id }}/reset-password</span></span></template>
      <form @submit.prevent="submitReset">
        <p class="muted" style="font-size:12px;margin-bottom:12px">给 <b style="color:var(--ink)">{{ resetTarget?.nickname || resetTarget?.username }}</b> 设置新密码。</p>
        <div class="form-row"><label>新密码 password · 6–32 位</label><input v-model="resetPwd" class="field" type="password" placeholder="至少 6 位" autocomplete="new-password" /></div>
        <div class="form-note">重置后该用户现有登录态会失效，需要用新密码重新登录。</div>
        <div class="modal-foot"><button class="btn" type="button" @click="resetTarget = null">取消</button><button class="btn primary" type="submit">确认重置</button></div>
      </form>
    </BaseModal>
  </div>
</template>
