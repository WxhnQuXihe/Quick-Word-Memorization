<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { LibraryBig, Users, Star, MessageSquare, Clock3 } from 'lucide-vue-next'
import { getDashboard } from '../api/admin'

const stats = ref<any>(null)
const fmt = (n: number | undefined) => (n ?? 0).toLocaleString()
const uptime = (sec: number | undefined) => {
  const d = Math.floor((sec || 0) / 86400)
  const h = Math.floor(((sec || 0) % 86400) / 3600)
  return d > 0 ? `${d}天 ${String(h).padStart(2, '0')}时` : `${h}小时`
}
const importStatus = (s: number) => s === 1 ? '成功' : s === 2 ? '部分失败' : '失败'
onMounted(async () => { stats.value = await getDashboard() })
</script>

<template>
  <div class="dash">
    <section class="kpis">
      <div class="kpi">
        <div class="kpi-icon"><LibraryBig :size="17" :stroke-width="1.7" /></div>
        <div class="kpi-label">词条总量</div>
        <div class="kpi-value">{{ fmt(stats?.wordCount) }}</div>
        <div class="kpi-note">{{ stats?.bookCount || 0 }} 本词书</div>
      </div>
      <div class="kpi">
        <div class="kpi-icon"><Users :size="17" :stroke-width="1.7" /></div>
        <div class="kpi-label">注册用户</div>
        <div class="kpi-value">{{ fmt(stats?.userCount) }}</div>
        <div class="kpi-note">不开放注册</div>
      </div>
      <div class="kpi">
        <div class="kpi-icon"><Star :size="17" :stroke-width="1.7" /></div>
        <div class="kpi-label">收藏总数</div>
        <div class="kpi-value">{{ fmt(stats?.favoriteCount) }}</div>
        <div class="kpi-note">{{ fmt(stats?.knownCount) }} 个熟词</div>
      </div>
      <div class="kpi">
        <div class="kpi-icon"><MessageSquare :size="17" :stroke-width="1.7" /></div>
        <div class="kpi-label">待处理反馈</div>
        <div class="kpi-value">{{ fmt(stats?.openFeedbackCount) }}</div>
        <div class="kpi-note">需要回复</div>
      </div>
    </section>

    <section class="grid">
      <div class="panel books">
        <div class="panel-head"><h2>词书运行状态</h2><span>{{ stats?.bookCount || 0 }} 本</span></div>
        <table>
          <thead><tr><th>词书</th><th>词数</th><th>状态</th><th>排序</th><th>最近更新</th></tr></thead>
          <tbody>
            <tr v-for="b in (stats?.books || [])" :key="b.id">
              <td><div class="book"><b>{{ b.name }}</b><span>{{ b.code }}</span></div></td>
              <td class="mono">{{ fmt(b.wordCount) }}</td>
              <td><span class="pill" :class="{ draft: b.status !== 1 }">{{ b.status === 1 ? '已上架' : '草稿' }}</span></td>
              <td class="mono">{{ b.sort }}</td>
              <td class="mono">{{ (b.updateTime || '-').replace('T', ' ').slice(0, 16) }}</td>
            </tr>
            <tr v-if="!stats?.books?.length"><td colspan="5" class="empty-cell">还没有词书</td></tr>
          </tbody>
        </table>
      </div>

      <div class="side">
        <div class="panel">
          <div class="panel-head"><h2>系统</h2><span>运行中</span></div>
          <div class="telemetry">
            <div><span>JVM 内存</span><b>{{ stats ? `${stats.jvmUsedMb || 0} / ${stats.jvmMaxMb || 0} MB` : '—' }}</b></div>
            <div><span>运行时长</span><b>{{ stats ? uptime(stats.uptimeSeconds) : '—' }}</b></div>
          </div>
        </div>
        <div class="panel">
          <div class="panel-head"><h2>最近导入</h2><span>最近 5 条</span></div>
          <div class="log">
            <div v-for="e in (stats?.recentImports || [])" :key="e.id" class="log-row">
              <span class="mono time">{{ (e.createTime || '').replace('T', ' ').slice(11, 16) }}</span>
              <span class="log-kind" :class="{ bad: e.status !== 1 }">{{ importStatus(e.status) }}</span>
              <span class="msg">{{ e.fileName || '-' }} · {{ e.successRows || 0 }}/{{ e.successRows + e.failRows || 0 }}</span>
            </div>
            <div v-if="!stats?.recentImports?.length" class="empty-cell">暂无导入记录</div>
          </div>
        </div>
      </div>
    </section>

    <section class="bottom">
      <div class="panel">
        <div class="panel-head"><h2>学习活跃度</h2><span>近 14 天 · 词数</span></div>
        <div class="bars">
          <div v-for="(v, i) in (stats?.activity || [])" :key="i" class="bar-col" :style="{ height: Math.max(3, Math.min(100, v * 12)) + '%' }" :title="`${v} 词`"><span>{{ i + 1 }}</span></div>
        </div>
      </div>
      <div class="panel">
        <div class="panel-head"><h2>最近用户</h2><span>{{ stats?.userCount || 0 }} 位</span></div>
        <div class="users">
          <div v-for="u in (stats?.recentUsers || [])" :key="u.id" class="user">
            <div class="ava">{{ (u.nickname || u.username || '?').slice(0, 1) }}</div>
            <div class="info"><b>{{ u.nickname || u.username }}</b><span>@{{ u.username }}</span></div>
            <div class="user-state">{{ u.status === 1 ? '正常' : '禁用' }}</div>
          </div>
          <div v-if="!stats?.recentUsers?.length" class="empty-cell">还没有用户</div>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.dash { display: flex; flex-direction: column; gap: 18px; }
.kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; }
.kpi { position: relative; border: 1px solid var(--line); background: var(--panel); padding: 16px 16px 14px; }
.kpi-icon { display: grid; place-items: center; width: 28px; height: 28px; color: var(--accent); border: 1px solid var(--line); background: var(--panel-2); margin-bottom: 16px; }
.kpi-label { color: var(--muted); font-size: 11px; }
.kpi-value { margin: 3px 0 2px; font-size: 30px; line-height: 1.1; letter-spacing: -.06em; font-weight: 500; font-variant-numeric: tabular-nums; }
.kpi-note { color: var(--muted); font-size: 10px; }
.grid { display: grid; grid-template-columns: 1.5fr 1fr; gap: 18px; align-items: start; }
.panel { border: 1px solid var(--line); background: var(--panel); overflow: hidden; }
.panel-head { display: flex; align-items: baseline; gap: 10px; padding: 15px 16px; border-bottom: 1px solid var(--line); }
.panel-head h2 { margin: 0; font-size: 13px; font-weight: 600; }
.panel-head span { margin-left: auto; color: var(--muted); font-size: 10px; }
table { width: 100%; border-collapse: collapse; }
th { padding: 10px 16px; border-bottom: 1px solid var(--line); color: var(--muted); text-align: left; font-size: 10px; font-weight: 500; }
td { padding: 12px 16px; border-bottom: 1px solid var(--line); font-size: 12px; }
tr:last-child td { border-bottom: 0; }
tbody tr:hover { background: #f8f9fb; }
.book { display: flex; flex-direction: column; gap: 2px; }
.book b { font-weight: 500; }
.book span { color: var(--muted); font-size: 9px; }
.mono { color: var(--muted); font-family: var(--mono); font-size: 10px; font-variant-numeric: tabular-nums; }
.pill { display: inline-flex; align-items: center; gap: 5px; color: var(--ok); font-size: 10px; }
.pill::before { content: ''; width: 5px; height: 5px; border-radius: 50%; background: var(--ok); }
.pill.draft { color: var(--warn); }
.pill.draft::before { background: var(--warn); }
.side { display: flex; flex-direction: column; gap: 18px; }
.telemetry { display: grid; grid-template-columns: 1fr 1fr; }
.telemetry div { padding: 14px 16px; border-right: 1px solid var(--line); }
.telemetry div:last-child { border-right: 0; }
.telemetry span { display: block; margin-bottom: 5px; color: var(--muted); font-size: 10px; }
.telemetry b { font-family: var(--mono); font-size: 13px; font-weight: 500; }
.log { padding: 12px 16px 15px; display: flex; flex-direction: column; gap: 9px; }
.log-row { display: grid; grid-template-columns: 38px 52px minmax(0, 1fr); gap: 7px; align-items: baseline; }
.log-kind { color: var(--ok); font-size: 10px; }
.log-kind.bad { color: var(--accent); }
.log-row .msg { overflow: hidden; color: var(--muted); font-size: 10px; text-overflow: ellipsis; white-space: nowrap; }
.empty-cell { padding: 18px 16px; color: var(--muted); font-size: 11px; }
.bottom { display: grid; grid-template-columns: 1.5fr 1fr; gap: 18px; }
.bars { display: flex; align-items: flex-end; gap: 5px; height: 136px; padding: 18px 16px 24px; border-top: 1px solid transparent; }
.bar-col { position: relative; flex: 1; min-height: 3px; background: var(--accent); opacity: .76; }
.bar-col span { position: absolute; bottom: -17px; left: 50%; transform: translateX(-50%); color: var(--muted); font-family: var(--mono); font-size: 8px; }
.users { display: flex; flex-direction: column; }
.user { display: flex; align-items: center; gap: 10px; padding: 10px 16px; border-bottom: 1px solid var(--line); }
.user:last-child { border-bottom: 0; }
.ava { display: grid; place-items: center; width: 26px; height: 26px; border: 1px solid var(--line); background: var(--panel-2); color: var(--accent); font-size: 10px; }
.info { flex: 1; }
.info b { display: block; font-size: 11px; font-weight: 500; }
.info span { display: block; color: var(--muted); font-size: 9px; }
.user-state { color: var(--muted); font-size: 10px; }
@media (max-width: 980px) {
  .kpis { grid-template-columns: 1fr 1fr; }
  .grid, .bottom { grid-template-columns: 1fr; }
}
@media (max-width: 520px) {
  .kpis { grid-template-columns: 1fr; }
}
</style>
