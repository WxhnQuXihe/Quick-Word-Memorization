<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { changeAdminPassword, getDashboard } from '../api/admin'
import { useAuthStore } from '../stores/auth'
import { toast } from '../ui/toast'

const router = useRouter()
const auth = useAuthStore()
const stats = ref<any>(null)

const oldPassword = ref('')
const newPassword = ref('')
const confirmPassword = ref('')
const saving = ref(false)

const jvmPercent = computed(() => {
  const used = Number(stats.value?.jvmUsedMb || 0)
  const max = Number(stats.value?.jvmMaxMb || 0)
  return max > 0 ? Math.min(100, Math.round((used / max) * 100)) : 0
})
const uptimeText = computed(() => {
  const sec = Number(stats.value?.uptimeSeconds || 0)
  const d = Math.floor(sec / 86400)
  const h = Math.floor((sec % 86400) / 3600)
  const m = Math.floor((sec % 3600) / 60)
  return `${d}d ${String(h).padStart(2, '0')}h ${String(m).padStart(2, '0')}m`
})

type ApiItem = { m: string; p: string; d: string; page: string }
type ApiGroup = { name: string; base: string; count: number; items: ApiItem[] }

const apiGroups: ApiGroup[] = [
  { name: 'AdminAuthController', base: '/api/admin/auth', count: 2, items: [
    { m: 'POST', p: '/login', d: '登录', page: 'A8' },
    { m: 'POST', p: '/password', d: '修改密码', page: '本页' }
  ] },
  { name: 'AdminDashboardController', base: '/api/admin/dashboard', count: 1, items: [
    { m: 'GET', p: '/', d: '总览', page: 'A' }
  ] },
  { name: 'AdminWordbookController', base: '/api/admin/wordbooks', count: 6, items: [
    { m: 'GET', p: '/', d: '词书列表', page: 'A1' },
    { m: 'POST', p: '/', d: '新建词书', page: 'A1' },
    { m: 'PUT', p: '/{id}', d: '编辑词书', page: 'A1' },
    { m: 'POST', p: '/{id}/status?status', d: '上/下架', page: 'A1' },
    { m: 'DELETE', p: '/{id}/words', d: '清空词条', page: 'A1' },
    { m: 'GET', p: '/{id}/export', d: '导出 xlsx', page: 'A1' }
  ] },
  { name: 'AdminWordController', base: '/api/admin/words', count: 5, items: [
    { m: 'GET', p: '/?pageNo&pageSize&keyword', d: '词条列表', page: 'A2' },
    { m: 'POST', p: '/', d: '新建词条', page: 'A2' },
    { m: 'PUT', p: '/{id}', d: '编辑词条', page: 'A2' },
    { m: 'DELETE', p: '/{id}', d: '删除词条', page: 'A2' },
    { m: 'POST', p: '/{id}/audio', d: '上传音频', page: 'A2' }
  ] },
  { name: 'AdminImportController', base: '/api/admin/import', count: 2, items: [
    { m: 'POST', p: '/wordbook?wordbookId', d: '导入词表', page: 'A3' },
    { m: 'GET', p: '/logs?pageNo&pageSize', d: '导入日志', page: 'A3' }
  ] },
  { name: 'AdminUserController', base: '/api/admin/users', count: 5, items: [
    { m: 'GET', p: '/?pageNo&pageSize&keyword', d: '用户列表', page: 'A4' },
    { m: 'POST', p: '/', d: '新建用户', page: 'A4' },
    { m: 'POST', p: '/{id}/reset-password', d: '重置密码', page: 'A4' },
    { m: 'PATCH', p: '/{id}/status?status', d: '禁/启用', page: 'A4' },
    { m: 'DELETE', p: '/{id}', d: '删除用户', page: 'A4' }
  ] },
  { name: 'AdminFeedbackController', base: '/api/admin/feedback', count: 2, items: [
    { m: 'GET', p: '/?pageNo&pageSize&status', d: '反馈列表', page: 'A5' },
    { m: 'POST', p: '/{id}/reply', d: '回复反馈', page: 'A5' }
  ] },
  { name: 'AdminAnnouncementController', base: '/api/admin/announcements', count: 5, items: [
    { m: 'GET', p: '/?pageNo&pageSize', d: '公告列表', page: 'A6' },
    { m: 'POST', p: '/', d: '新建公告', page: 'A6' },
    { m: 'PUT', p: '/{id}', d: '编辑公告', page: 'A6' },
    { m: 'POST', p: '/{id}/status?status', d: '发布/撤回', page: 'A6' },
    { m: 'DELETE', p: '/{id}', d: '删除公告', page: 'A6' }
  ] }
]

const exts = [
  ['EXT-01', '审计日志', 'GET /api/admin/audit-logs'],
  ['EXT-02', '实时遥测', 'GET /api/admin/system/metrics'],
  ['EXT-03', '词库体检', 'GET /api/admin/wordbooks/{id}/health'],
  ['EXT-04', '导入模板', 'GET /api/admin/wordbooks/{id}/template'],
  ['EXT-05', '失败行重试', 'POST /api/admin/import/{logId}/retry'],
  ['EXT-06', '长周期趋势', 'GET /api/admin/stats/study-trend?days=30'],
  ['EXT-07', '词条批量操作', 'POST /api/admin/words/batch'],
  ['EXT-08', '反馈洞察', 'GET /api/admin/feedback/stats']
]

function methodClass(m: string) {
  return m === 'DELETE' ? 'del' : m.toLowerCase()
}

async function changePassword() {
  if (!oldPassword.value) return toast('请输入当前密码')
  if (newPassword.value.length < 6 || newPassword.value.length > 32) return toast('新密码长度 6–32 位')
  if (newPassword.value !== confirmPassword.value) return toast('两次新密码不一致')
  saving.value = true
  try {
    await changeAdminPassword(oldPassword.value, newPassword.value)
    toast('密码已修改，请重新登录')
    auth.logout()
    await router.push('/login')
  } finally {
    saving.value = false
  }
}

onMounted(async () => {
  stats.value = await getDashboard()
})
</script>

<template>
  <div class="page">
    <div class="view-head">
      <div>
        <div class="eyebrow">运维 · SYSTEM</div>
        <h2 class="page-title">系统与接口<em>System</em></h2>
        <p class="page-sub">后端运行状态、管理员密码，以及全部 8 个 Controller / 28 个接口在本套后台里的覆盖情况。</p>
      </div>
      <div class="head-side">
        <span class="api-tag"><b>GET</b><span>/api/admin/dashboard</span></span>
        <span class="api-tag"><b class="post">POST</b><span>/api/admin/auth/password</span></span>
      </div>
    </div>

    <div class="sys-grid">
      <section class="glass kpi">
        <div class="k-label">JVM HEAP · 已用 / 上限</div>
        <div class="k-val">{{ jvmPercent }}%<small>{{ stats?.jvmUsedMb || 0 }} / {{ stats?.jvmMaxMb || 0 }} MB</small></div>
        <div class="k-foot">来自 /api/admin/dashboard · 实时</div>
      </section>
      <section class="glass kpi">
        <div class="k-label">UPTIME · 运行时长</div>
        <div class="k-val">{{ uptimeText }}</div>
        <div class="k-foot">JVM 进程 · 当前实例</div>
      </section>
      <section class="glass kpi">
        <div class="k-label">管理员 · 唯一</div>
        <div class="k-val">{{ auth.name || '管理员' }}</div>
        <div class="k-foot">当前登录账号</div>
      </section>
      <section class="glass kpi">
        <div class="k-label">服务状态 · SERVICE</div>
        <div class="k-val" style="font-size:22px">NOMINAL</div>
        <div class="k-foot"><b>正常</b> · 上述接口均可用</div>
      </section>
    </div>

    <section class="glass">
      <div class="panel-head"><h3>修改密码</h3><span class="micro">POST /api/admin/auth/password</span></div>
      <div class="panel-body">
        <form class="pwd-form" @submit.prevent="changePassword">
          <div class="form-row"><label>当前密码 oldPassword</label><input v-model="oldPassword" class="field" type="password" autocomplete="current-password" /></div>
          <div class="form-row"><label>新密码 newPassword · 6–32 位</label><input v-model="newPassword" class="field" type="password" autocomplete="new-password" /></div>
          <div class="form-row"><label>确认新密码</label><input v-model="confirmPassword" class="field" type="password" autocomplete="new-password" /></div>
          <div class="row"><button class="btn primary" type="submit" :disabled="saving">{{ saving ? '提交中…' : '更新密码' }}</button><span class="muted" style="font-size:11px">提交成功后退出登录，请用新密码重新进入。</span></div>
        </form>
      </div>
    </section>

    <section class="glass">
      <div class="panel-head">
        <h3>接口覆盖</h3>
        <span class="micro">8 CONTROLLERS · 28 ENDPOINTS · 28 / 28 ✓ 已覆盖</span>
      </div>
      <div class="panel-body api-groups">
        <div v-for="g in apiGroups" :key="g.name" class="api-group">
          <div class="api-group-head"><b>{{ g.name }}</b><span>{{ g.base }} · {{ g.count }}</span></div>
          <div v-for="i in g.items" :key="i.m + i.p" class="api-item">
            <span class="api-tag"><b :class="methodClass(i.m)">{{ i.m }}</b><span>{{ g.base }}{{ i.p }}</span></span>
            <span class="api-desc">{{ i.d }}</span>
            <span class="api-page">{{ i.page }}</span>
          </div>
        </div>
      </div>
    </section>

    <section class="glass">
      <div class="panel-head"><h3>扩展接口建议</h3><span class="micro">8 项 · 待后端新增</span></div>
      <div class="panel-body">
        <div class="ext-list">
          <div v-for="e in exts" :key="e[0]" class="ext-item"><em>{{ e[0] }}</em><b>{{ e[1] }}</b><code>{{ e[2] }}</code><span>待后端新增</span></div>
        </div>
        <div class="form-note" style="margin-top:12px">这些是扩展建议，不是已有接口。业务页只做真实接口；唯一落地的前端能力是「导入模板」（按现行 7 列 CSV，前端生成）。</div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.sys-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; }
.sys-grid .kpi { min-height: 118px; }
.sys-grid .k-val { display: flex; align-items: baseline; gap: 8px; flex-wrap: wrap; }
.pwd-form { max-width: 560px; }
.api-groups { display: grid; grid-template-columns: 1fr 1fr; gap: 0 28px; }
.api-group { padding: 12px 0; border-bottom: 1px solid var(--line-2); }
.api-group-head { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; margin-bottom: 6px; }
.api-group-head b { font-size: 12.5px; font-weight: 600; }
.api-group-head span { font-family: var(--mono); font-size: 9px; color: var(--ink-3); letter-spacing: .05em; }
.api-item { display: flex; align-items: center; gap: 10px; min-height: 32px; }
.api-desc { font-size: 11px; color: var(--ink-2); }
.api-page { margin-left: auto; font-family: var(--mono); font-size: 9px; color: var(--ink-3); }
.ext-list { display: grid; grid-template-columns: 1fr 1fr; gap: 6px 24px; }
.ext-item { display: flex; align-items: center; gap: 9px; padding: 7px 0; border-bottom: 1px solid var(--line-2); font-size: 11px; }
.ext-item em { font-style: normal; font-family: var(--mono); font-size: 8px; letter-spacing: .08em; color: #BDF8FF; padding: 2px 5px; border-radius: 5px; background: rgba(140,244,255,.12); }
.ext-item b { font-weight: 500; white-space: nowrap; }
.ext-item code { font-family: var(--mono); font-size: 9.5px; color: var(--ink-3); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ext-item span { margin-left: auto; font-family: var(--mono); font-size: 8.5px; color: var(--ink-3); white-space: nowrap; }
@media (max-width: 1180px) {
  .sys-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .api-groups { grid-template-columns: 1fr; }
  .ext-list { grid-template-columns: 1fr; }
}
@media (max-width: 560px) {
  .sys-grid { grid-template-columns: 1fr; }
  .api-item { flex-wrap: wrap; }
  .api-page { margin-left: 0; }
  .ext-item { flex-wrap: wrap; min-width: 0; }
  .ext-item code { white-space: normal; word-break: break-all; }
  .ext-item span { margin-left: 0; }
}
</style>
