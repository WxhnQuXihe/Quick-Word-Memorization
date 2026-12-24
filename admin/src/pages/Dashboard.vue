<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { getDashboard } from '../api/admin'
import AnimatedNumber from '../components/AnimatedNumber.vue'

const stats = ref<any>(null)
const loading = ref(true)

const fmt = (n: number | undefined) => (n ?? 0).toLocaleString()

/* ── 折线图：viewBox 宽度跟随容器实际像素宽（1 SVG 单位 = 1 CSS px）
      之前用 viewBox=760 + preserveAspectRatio="none" 横向拉伸，宽屏下 circle 会被拉成椭圆、文字也会被压扁。 ── */
const CH = 150
const PAD_L = 34
const PAD_R = 8
const TOP_Y = 12
const BOT_Y = 128

const chartBox = ref<HTMLElement | null>(null)
const chartW = ref(760)
let ro: ResizeObserver | null = null

function syncChartWidth() {
  const el = chartBox.value
  if (!el) return
  const w = Math.round(el.clientWidth)
  if (w > 0 && Math.abs(w - chartW.value) > 0.5) chartW.value = Math.max(280, w)
}

const jvmPercent = computed(() => {
  const used = Number(stats.value?.jvmUsedMb || 0)
  const max = Number(stats.value?.jvmMaxMb || 0)
  return max > 0 ? Math.min(100, Math.round((used / max) * 100)) : 0
})
const ringOffset = computed(() => 339.3 * (1 - jvmPercent.value / 100))

const uptimeText = computed(() => {
  const sec = Number(stats.value?.uptimeSeconds || 0)
  const d = Math.floor(sec / 86400)
  const h = Math.floor((sec % 86400) / 3600)
  const m = Math.floor((sec % 3600) / 60)
  return `${d}d ${String(h).padStart(2, '0')}h ${String(m).padStart(2, '0')}m`
})

const activity = computed<number[]>(() => (stats.value?.activity || []).map((n: any) => Number(n) || 0))
const activityTotal = computed(() => activity.value.reduce((a, b) => a + b, 0))

const NICE = [4, 8, 12, 16, 20, 24, 32, 40, 48, 60, 80, 100, 120, 160, 200, 240, 320, 400, 480, 600, 800, 1000, 1200, 1600, 2000, 2400, 3200, 4000, 8000, 10000]
function niceMax(v: number) {
  if (v <= 4) return 4
  return NICE.find((n) => n >= v) ?? Math.ceil(v / 1000) * 1000
}

const chart = computed(() => {
  const values = activity.value.length ? activity.value : [0]
  const W = chartW.value
  const max = niceMax(Math.max(...values, 1))
  const step = values.length > 1 ? (W - PAD_L - PAD_R) / (values.length - 1) : 0
  const pts = values.map((v, i) => ({
    x: PAD_L + step * i,
    y: BOT_Y - (v / max) * (BOT_Y - TOP_Y),
    v
  }))
  const line = pts.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(' ')
  const last = pts.length - 1
  const ticks = [1, 0.75, 0.5, 0.25, 0].map((f) => ({
    y: BOT_Y - f * (BOT_Y - TOP_Y),
    label: String(Math.round(max * f))
  }))
  const labels = [0, 4, 8, 13]
    .filter((i) => i < values.length)
    .map((i) => ({ i, text: dateLabel(i, values.length), anchor: i === 0 ? 'start' : i === last ? 'end' : 'middle' }))
  return {
    W,
    line,
    area: `${line} L${pts[last].x.toFixed(2)},${BOT_Y} L${pts[0].x.toFixed(2)},${BOT_Y} Z`,
    points: pts,
    ticks,
    labels
  }
})

/* 悬停十字线 + 真实数值浮层 */
const hoverIdx = ref(-1)
const hoverInfo = computed(() => {
  const i = hoverIdx.value
  const p = chart.value.points[i]
  if (!p) return null
  return { x: p.x, y: p.y, v: p.v, label: dateLabel(i, activity.value.length || 1) }
})
const tipLeft = computed(() => {
  const h = hoverInfo.value
  if (!h) return 0
  return Math.min(Math.max(h.x, 82), Math.max(82, chartW.value - 82))
})
function onChartMove(e: PointerEvent) {
  const el = e.currentTarget as SVGSVGElement
  const r = el.getBoundingClientRect()
  if (!r.width || !chart.value.points.length) return
  const x = ((e.clientX - r.left) / r.width) * chartW.value
  let best = 0
  let bd = Infinity
  chart.value.points.forEach((p, i) => {
    const d = Math.abs(p.x - x)
    if (d < bd) {
      bd = d
      best = i
    }
  })
  hoverIdx.value = best
}

function dateLabel(index: number, count: number) {
  const d = new Date()
  d.setDate(d.getDate() - (count - 1 - index))
  return `${d.getMonth() + 1}/${d.getDate()}`
}

const recentEvents = computed(() => {
  const rows = stats.value || {}
  const bookName = (id: number) => rows.books?.find((b: any) => b.id === id)?.name || `词书 #${id}`
  const imports = (rows.recentImports || []).map((x: any) => ({
    kind: 'import',
    title: x.fileName || '导入任务',
    sub: `${bookName(x.wordbookId)} · ${x.successRows ?? 0} / ${(x.successRows ?? 0) + (x.failRows ?? 0)} 行成功`,
    tag: x.status === 1 ? '完成' : '部分失败',
    cls: x.status === 1 ? 'ok' : 'warn',
    time: x.createTime || ''
  }))
  const users = (rows.recentUsers || []).map((u: any) => ({
    kind: 'user',
    title: `${u.nickname || u.username} 加入`,
    sub: `@${u.username} · ${(u.createTime || '').replace('T', ' ').slice(0, 16)}`,
    tag: '新用户',
    cls: 'ok',
    time: u.createTime || ''
  }))
  return [...imports, ...users].sort((a, b) => String(b.time).localeCompare(String(a.time))).slice(0, 5)
})

onMounted(async () => {
  if (chartBox.value && typeof ResizeObserver !== 'undefined') {
    syncChartWidth()
    ro = new ResizeObserver(syncChartWidth)
    ro.observe(chartBox.value)
  }
  try {
    stats.value = await getDashboard()
  } finally {
    loading.value = false
  }
})

onBeforeUnmount(() => ro?.disconnect())
</script>

<template>
  <div class="dash" :class="{ loading }">
    <div class="view-head">
      <div>
        <div class="eyebrow">OVERVIEW · 控制台</div>
        <h2 class="page-title">总览<em>Overview</em></h2>
        <p class="page-sub">今天要处理的事，和这套系统现在的样子，都在这一页。</p>
      </div>
      <div class="head-side">
        <span class="api-tag"><b>GET</b><span>/api/admin/dashboard</span></span>
      </div>
    </div>

    <section class="bento">
      <section class="glass hero">
        <div class="chrome-ring"></div><div class="chrome"></div>
        <div class="lbl"><b>词条总量</b> / Total Words</div>
        <div class="big"><AnimatedNumber :value="stats?.wordCount" :duration="1200" /><small>WORDS</small></div>
        <div class="delta-row">
          <span class="sub">{{ stats?.bookCount || 0 }} 本词书 · 已掌握 <b style="color:#CFE5F2;font-weight:500">{{ fmt(stats?.knownCount) }}</b></span>
        </div>
        <div class="spark">
          <svg viewBox="0 0 640 64" preserveAspectRatio="none" aria-hidden="true">
            <defs>
              <linearGradient id="heroFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8CF4FF" stop-opacity=".30" /><stop offset="1" stop-color="#8CF4FF" stop-opacity="0" /></linearGradient>
              <linearGradient id="heroLine" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#7C93FF" stop-opacity=".2" /><stop offset=".55" stop-color="#8CF4FF" /><stop offset="1" stop-color="#E8FDFF" /></linearGradient>
            </defs>
            <path d="M0,58 C60,48 90,50 130,42 C170,34 200,44 240,36 C280,28 310,14 350,22 C390,30 420,34 460,24 C500,14 530,10 570,14 C600,17 620,10 640,6 L640,64 L0,64 Z" fill="url(#heroFill)" />
            <path d="M0,58 C60,48 90,50 130,42 C170,34 200,44 240,36 C280,28 310,14 350,22 C390,30 420,34 460,24 C500,14 530,10 570,14 C600,17 620,10 640,6" fill="none" stroke="url(#heroLine)" stroke-width="2" vector-effect="non-scaling-stroke" stroke-linecap="round" />
          </svg>
        </div>
      </section>

      <section class="glass kpi">
        <div class="lbl"><b>注册用户</b></div>
        <div class="v"><AnimatedNumber :value="stats?.userCount" :delay="80" /><small>USERS</small></div>
        <div class="foot">不开放注册 · 由后台创建</div>
      </section>
      <section class="glass kpi">
        <div class="lbl"><b>收藏总数</b></div>
        <div class="v"><AnimatedNumber :value="stats?.favoriteCount" :delay="160" /><small>FAVS</small></div>
        <div class="foot">熟词 <b>{{ fmt(stats?.knownCount) }}</b> 个</div>
      </section>
      <section class="glass kpi">
        <div class="lbl"><b>待处理反馈</b></div>
        <div class="v"><AnimatedNumber :value="stats?.openFeedbackCount" :delay="240" /><small>OPEN</small></div>
        <div class="foot low">需要回复</div>
        <RouterLink class="go" to="/feedback">去回复 <svg viewBox="0 0 24 24"><path d="M7 17 17 7M9 7h8v8" /></svg></RouterLink>
      </section>

      <section class="glass chart">
        <div class="card-head">
          <h3>学习活跃</h3>
          <span class="micro">LAST 14 DAYS · 次 / 日</span>
        </div>
        <div class="nums">
          <b><AnimatedNumber :value="activityTotal" :delay="120" /></b><span>次学习</span>
          <i class="sp"></i>
          <span v-if="stats" class="hint">HOVER · 查看每日</span>
        </div>
        <div ref="chartBox" class="chart-box">
          <svg
            v-if="stats"
            :viewBox="`0 0 ${chart.W} ${CH}`"
            :width="chart.W"
            :height="CH"
            aria-label="近 14 日学习活跃"
            @pointermove="onChartMove"
            @pointerleave="hoverIdx = -1"
          >
            <defs>
              <linearGradient id="areaFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8CF4FF" stop-opacity=".26" /><stop offset=".7" stop-color="#7C93FF" stop-opacity=".04" /><stop offset="1" stop-color="#7C93FF" stop-opacity="0" /></linearGradient>
              <linearGradient id="lineGrad" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#7C93FF" /><stop offset=".5" stop-color="#8CF4FF" /><stop offset="1" stop-color="#EAFFFF" /></linearGradient>
            </defs>
            <g class="grid" stroke="rgba(255,255,255,.06)" stroke-width="1">
              <line v-for="(t, k) in chart.ticks" :key="k" :x1="PAD_L" :x2="chart.W - PAD_R" :y1="t.y" :y2="t.y" />
            </g>
            <g class="ylab" font-family="Cascadia Mono,Consolas,monospace" font-size="9" fill="#5B6880" text-anchor="end">
              <text v-for="(t, k) in chart.ticks" :key="k" x="26" :y="t.y + 3.2">{{ t.label }}</text>
            </g>
            <path class="area" :d="chart.area" fill="url(#areaFill)" />
            <path class="line" :d="chart.line" pathLength="1" fill="none" stroke="url(#lineGrad)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" />
            <g fill="#070C12" stroke="#8CF4FF" stroke-width="1.6">
              <circle v-for="(p, i) in chart.points" :key="i" class="dt" :cx="p.x" :cy="p.y" r="2.8" :style="{ animationDelay: `${360 + i * 52}ms` }" />
            </g>
            <g v-if="hoverInfo">
              <line :x1="hoverInfo.x" :x2="hoverInfo.x" :y1="TOP_Y" :y2="BOT_Y" stroke="rgba(140,244,255,.35)" stroke-width="1" stroke-dasharray="3 3" />
              <circle :cx="hoverInfo.x" :cy="hoverInfo.y" r="6.5" fill="rgba(140,244,255,.18)" />
              <circle :cx="hoverInfo.x" :cy="hoverInfo.y" r="3.2" fill="#05070B" stroke="#EAFFFF" stroke-width="1.8" />
            </g>
            <g font-family="Cascadia Mono,Consolas,monospace" font-size="9" fill="#5B6880">
              <text v-for="l in chart.labels" :key="l.i" :x="chart.points[l.i]?.x" :y="146" :text-anchor="l.anchor">{{ l.text }}</text>
            </g>
          </svg>
          <div v-if="hoverInfo" class="tip" :style="{ left: `${tipLeft}px`, top: `${hoverInfo.y}px` }">
            <b>{{ fmt(hoverInfo.v) }}</b><span>次学习 · {{ hoverInfo.label }}</span>
          </div>
          <div v-if="!stats" class="chart-skel"><span class="skel"></span></div>
        </div>
      </section>

      <section class="glass tele">
        <div class="card-head"><h3>系统遥测</h3><span class="micro">JVM · RUNTIME</span></div>
        <div class="body">
          <div class="ring">
            <svg viewBox="0 0 132 132">
              <defs><linearGradient id="ringGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7C93FF" /><stop offset=".6" stop-color="#8CF4FF" /><stop offset="1" stop-color="#F0FEFF" /></linearGradient></defs>
              <circle cx="66" cy="66" r="54" fill="none" stroke="rgba(255,255,255,.07)" stroke-width="8" />
              <circle cx="66" cy="66" r="54" fill="none" stroke="url(#ringGrad)" stroke-width="8" stroke-linecap="round" stroke-dasharray="339.3" :stroke-dashoffset="ringOffset" style="filter:drop-shadow(0 0 10px rgba(140,244,255,.55))" />
            </svg>
            <div class="c"><div><b>{{ jvmPercent }}%</b><span>JVM HEAP</span></div></div>
          </div>
          <div class="kv">
            <div class="row"><span>UPTIME</span><b>{{ uptimeText }}</b></div>
            <div class="row"><span>HEAP</span><b>{{ stats?.jvmUsedMb || 0 }} / {{ stats?.jvmMaxMb || 0 }} MB</b></div>
            <div class="row"><span>已掌握</span><b><AnimatedNumber :value="stats?.knownCount" :delay="200" /></b></div>
            <div class="row"><span>收藏</span><b><AnimatedNumber :value="stats?.favoriteCount" :delay="260" /></b></div>
          </div>
        </div>
      </section>

      <section class="glass books">
        <div class="card-head">
          <h3>词书运行</h3><span class="micro">WORDBOOK OPS</span>
          <RouterLink class="go" to="/wordbooks">全部词书 <svg viewBox="0 0 24 24"><path d="M7 17 17 7M9 7h8v8" /></svg></RouterLink>
        </div>
        <div class="list">
          <div v-for="b in (stats?.books || []).slice(0, 5)" :key="b.id" class="brow">
            <div class="btile">{{ (b.cover || b.name || '书').slice(0, 1) }}</div>
            <div class="bname"><b>{{ b.name }}</b><span>{{ b.code }}</span></div>
            <div class="bnum">{{ fmt(b.wordCount) }} 词</div>
            <div class="bar"><div class="t"><i :style="{ width: Math.min(100, (b.difficulty || 0) * 10) + '%' }"></i></div><b>{{ b.difficulty || '-' }}</b></div>
            <div class="st" :class="{ off: b.status !== 1 }"><i></i>{{ b.status === 1 ? '已上架' : '已下架' }}</div>
          </div>
          <div v-if="!stats?.books?.length" class="empty">还没有词书</div>
        </div>
      </section>

      <section class="glass feed">
        <div class="card-head"><h3>最近动态</h3><span class="micro">RECENT ACTIVITY</span></div>
        <div style="margin-top:6px">
          <div v-for="(e, i) in recentEvents" :key="i" class="frow">
            <div class="fic">
              <svg v-if="e.kind === 'import'" viewBox="0 0 24 24"><path d="M12 16V4" /><path d="m7 9 5-5 5 5" /><path d="M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3" /></svg>
              <svg v-else viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.4" /><path d="M2.5 20a6.5 6.5 0 0 1 13 0" /></svg>
            </div>
            <div class="fmain"><b>{{ e.title }}</b><span>{{ e.sub }}</span></div>
            <span class="ftag" :class="e.cls">{{ e.tag }}</span>
          </div>
          <div v-if="!recentEvents.length" class="empty">暂无动态</div>
        </div>
      </section>
    </section>
  </div>
</template>

<style scoped>
.dash { display: flex; flex-direction: column; gap: 14px; }
.bento { display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); gap: 14px; }
.hero { grid-column: span 6; padding: 22px 24px 18px; display: flex; flex-direction: column; min-height: 206px; }
.lbl { display: flex; align-items: center; gap: 8px; font-family: var(--mono); font-size: 9.5px; letter-spacing: .18em; color: var(--ink-3); text-transform: uppercase; }
.lbl b { color: var(--ink-2); font-weight: 400; letter-spacing: .06em; font-family: var(--sans); font-size: 11.5px; }
.lbl::before { content: ""; width: 14px; height: 1px; background: rgba(140,244,255,.65); }
.hero .big { font-size: 74px; font-weight: 300; letter-spacing: -.035em; line-height: 1; margin-top: 16px; font-variant-numeric: tabular-nums;
  background: linear-gradient(180deg, #FFFFFF 20%, #A9D6E8 100%); -webkit-background-clip: text; background-clip: text; color: transparent; }
.hero .big small { font-size: 13px; font-weight: 400; letter-spacing: .2em; color: var(--ink-3); margin-left: 12px; font-family: var(--mono); -webkit-text-fill-color: var(--ink-3); }
.hero .delta-row { display: flex; align-items: center; gap: 10px; margin-top: 14px; flex-wrap: wrap; }
.hero .sub { font-size: 12px; color: var(--ink-3); }
.hero .spark { position: absolute; left: 0; right: 0; bottom: 0; height: 64px; z-index: 0; opacity: .95; }
.hero .spark svg { width: 100%; height: 100%; display: block; }
.chrome { position: absolute; right: 26px; top: 24px; width: 112px; height: 112px; border-radius: 50%; z-index: 1;
  background: conic-gradient(from 20deg, #FFFFFF, #5E6A7E 18%, #E8F8FF 34%, #2B3442 52%, #B9C6D6 68%, #FFFFFF 82%, #4A5568 100%);
  filter: saturate(.9) contrast(1.05); animation: spin 16s linear infinite; }
.chrome::before { content: ""; position: absolute; inset: 7px; border-radius: 50%; background: radial-gradient(120% 120% at 30% 20%, #10161F, #05080D 70%);
  box-shadow: inset 0 2px 10px rgba(0,0,0,.9), inset 0 -1px 0 rgba(255,255,255,.12); }
.chrome::after { content: ""; position: absolute; inset: 7px; border-radius: 50%; background: radial-gradient(60% 50% at 32% 26%, rgba(140,244,255,.28), transparent 62%); mix-blend-mode: screen; }
.chrome-ring { position: absolute; right: 26px; top: 24px; width: 112px; height: 112px; border-radius: 50%; border: 1px dashed rgba(255,255,255,.14); z-index: 0; animation: spin 40s linear infinite reverse;
  box-shadow: 0 0 60px -10px rgba(120,220,255,.35); }
@keyframes spin { to { transform: rotate(360deg); } }
/* 小 KPI 卡：数字紧跟标签（原先 margin-top:auto 导致数字沉到卡片底部），底部留给跳转链接 */
.kpi { grid-column: span 2; padding: 18px 18px 14px; display: flex; flex-direction: column; min-height: 206px; }
.kpi .v { font-size: 36px; font-weight: 300; letter-spacing: -.03em; line-height: 1; margin-top: 14px; font-variant-numeric: tabular-nums; }
.kpi .v small { font-family: var(--mono); font-size: 9px; letter-spacing: .16em; color: var(--ink-3); margin-left: 6px; vertical-align: middle; }
.kpi .foot { margin-top: auto; padding-top: 10px; font-size: 11px; color: var(--ink-3); display: flex; align-items: center; gap: 6px; }
.kpi .foot b { color: #8FF5D2; font-weight: 500; }
.kpi .foot.low b { color: #FFB3BC; }
.kpi .go { margin-top: 9px; align-self: flex-start; display: inline-flex; align-items: center; gap: 5px; font-size: 11px; color: var(--cyan); height: 22px; }
.kpi .go svg { width: 12px; height: 12px; fill: none; stroke: currentColor; stroke-width: 1.8; }
.chart { grid-column: span 8; padding: 20px 24px 16px; min-height: 262px; }
.card-head { display: flex; align-items: center; gap: 12px; }
.card-head h3 { font-size: 15px; font-weight: 600; letter-spacing: .01em; }
.card-head .micro { font-family: var(--mono); font-size: 9.5px; letter-spacing: .16em; color: var(--ink-3); margin-left: auto; }
.chart .nums { display: flex; align-items: baseline; gap: 10px; margin-top: 14px; }
.chart .nums b { font-size: 34px; font-weight: 300; letter-spacing: -.02em; font-variant-numeric: tabular-nums; }
.chart .nums span { font-size: 12px; color: var(--ink-3); }
.chart .nums .sp { flex: 1; }
.chart .nums .hint { font-family: var(--mono); font-size: 9px; letter-spacing: .14em; color: var(--ink-3); }
.chart-box { position: relative; margin-top: 2px; }
.chart-box svg { display: block; width: 100%; height: 150px; }
.chart-box .line { stroke-dasharray: 1; stroke-dashoffset: 1; animation: draw 1.25s cubic-bezier(.45,0,.2,1) .08s forwards; }
.chart-box .area { opacity: 0; animation: fadeIn .9s ease .55s forwards; }
.chart-box .dt { opacity: 0; transform-box: fill-box; transform-origin: center; animation: pop .5s cubic-bezier(.2,1.5,.4,1) both; }
.chart-box .grid line, .chart-box .ylab { opacity: 0; animation: fadeIn .5s ease .1s forwards; }
@keyframes draw { to { stroke-dashoffset: 0; } }
@keyframes fadeIn { to { opacity: 1; } }
@keyframes pop { from { opacity: 0; transform: scale(.2); } to { opacity: 1; transform: scale(1); } }
.chart-skel { height: 150px; padding-top: 2px; display: flex; }
.chart-skel .skel { flex: 1; height: 100%; border-radius: 14px; }
.chart .tip { position: absolute; transform: translate(-50%, calc(-100% - 12px)); pointer-events: none; white-space: nowrap; display: flex; align-items: baseline; gap: 7px;
  padding: 6px 10px; border-radius: 10px; background: rgba(8, 14, 21, .92); border: 1px solid rgba(140, 244, 255, .35);
  box-shadow: 0 14px 34px -12px rgba(0, 0, 0, .9), 0 0 22px -8px rgba(140, 244, 255, .55); backdrop-filter: blur(12px); z-index: 4; }
.chart .tip b { font-size: 15px; font-weight: 500; color: #EAFFFF; font-variant-numeric: tabular-nums; }
.chart .tip span { font-size: 10px; color: var(--ink-3); }
.tele { grid-column: span 4; padding: 20px 22px 16px; display: flex; flex-direction: column; min-height: 262px; }
.tele .body { display: flex; align-items: center; gap: 20px; margin-top: 14px; flex: 1; }
.ring { position: relative; width: 132px; height: 132px; flex: none; }
.ring svg circle:last-child { transition: stroke-dashoffset 1.1s cubic-bezier(.22,.8,.24,1); }
.ring svg { width: 100%; height: 100%; transform: rotate(-90deg); }
.ring .c { position: absolute; inset: 0; display: grid; place-items: center; text-align: center; }
.ring .c b { font-size: 29px; font-weight: 300; letter-spacing: -.02em; line-height: 1; display: block; }
.ring .c span { font-family: var(--mono); font-size: 8.5px; letter-spacing: .18em; color: var(--ink-3); margin-top: 4px; display: block; }
.kv { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 11px; }
.kv .row { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; padding-bottom: 9px; border-bottom: 1px solid var(--line-2); }
.kv .row:last-child { border-bottom: 0; padding-bottom: 0; }
.kv .row span { font-family: var(--mono); font-size: 9px; letter-spacing: .14em; color: var(--ink-3); }
.kv .row b { font-family: var(--mono); font-size: 12px; font-weight: 400; color: var(--ink); font-variant-numeric: tabular-nums; }
.books { grid-column: span 7; padding: 20px 24px 12px; }
.books .list { margin-top: 8px; }
.books .go { margin-left: auto; font-size: 11.5px; color: var(--cyan); display: inline-flex; align-items: center; gap: 4px; }
.books .go svg { width: 12px; height: 12px; fill: none; stroke: currentColor; stroke-width: 1.8; }
.brow { display: grid; grid-template-columns: 36px minmax(0, 1.25fr) 86px 140px 76px; align-items: center; gap: 14px; height: 43px; border-bottom: 1px solid var(--line-2); transition: .18s; }
.brow:last-child { border-bottom: 0; }
.brow:hover { background: linear-gradient(90deg, transparent, rgba(140,244,255,.05), transparent); }
.btile { width: 32px; height: 32px; border-radius: 10px; display: grid; place-items: center; font-size: 13px; font-weight: 600; color: #DDFBFF;
  background: linear-gradient(150deg, rgba(140,244,255,.24), rgba(124,147,255,.08)); border: 1px solid rgba(140,244,255,.24); box-shadow: inset 0 1px 0 rgba(255,255,255,.3); }
.bname { min-width: 0; }
.bname b { display: block; font-size: 13.5px; font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.bname span { display: block; font-family: var(--mono); font-size: 9.5px; color: var(--ink-3); letter-spacing: .05em; margin-top: 2px; }
.bnum { font-family: var(--mono); font-size: 11.5px; color: var(--ink-2); text-align: right; font-variant-numeric: tabular-nums; }
.bar { display: flex; align-items: center; gap: 9px; }
.bar .t { flex: 1; height: 4px; border-radius: 9px; background: rgba(255,255,255,.08); overflow: hidden; }
.bar .t i { display: block; height: 100%; border-radius: 9px; background: linear-gradient(90deg, rgba(124,147,255,.75), var(--cyan)); box-shadow: 0 0 12px rgba(140,244,255,.7); transform-origin: left; animation: grow .9s cubic-bezier(.22,.8,.24,1) both; }
@keyframes grow { from { transform: scaleX(0); } to { transform: scaleX(1); } }
.bar b { font-family: var(--mono); font-size: 10px; font-weight: 400; color: var(--ink-2); width: 32px; text-align: right; }
.st { display: inline-flex; align-items: center; gap: 6px; font-size: 11px; color: var(--ink-2); white-space: nowrap; }
.st i { width: 6px; height: 6px; border-radius: 50%; background: var(--ok); box-shadow: 0 0 8px rgba(91,231,176,.9); }
.st.off { color: var(--ink-3); }
.st.off i { background: var(--ink-3); box-shadow: none; }
.feed { grid-column: span 5; padding: 20px 22px 14px; }
.frow { display: flex; align-items: center; gap: 11px; height: 43px; border-bottom: 1px solid var(--line-2); }
.frow:last-child { border-bottom: 0; }
.fic { width: 30px; height: 30px; border-radius: 10px; display: grid; place-items: center; flex: none; border: 1px solid var(--line-2); background: rgba(255,255,255,.04); color: var(--ink-2); }
.fic svg { width: 15px; height: 15px; fill: none; stroke: currentColor; stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; }
.fmain { flex: 1; min-width: 0; }
.fmain b { display: block; font-size: 12.5px; font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.fmain span { display: block; font-family: var(--mono); font-size: 9.5px; color: var(--ink-3); margin-top: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ftag { flex: none; font-family: var(--mono); font-size: 9px; letter-spacing: .06em; padding: 3px 8px; border-radius: 99px; border: 1px solid transparent; }
.ftag.ok { color: #8FF5D2; background: rgba(85,230,198,.1); border-color: rgba(85,230,198,.26); }
.ftag.warn { color: #FFD3A1; background: rgba(255,184,107,.1); border-color: rgba(255,184,107,.26); }
@media (max-width: 1180px) {
  .bento { grid-template-columns: repeat(6, minmax(0, 1fr)); }
  .hero, .chart, .books { grid-column: span 6; }
  .kpi { grid-column: span 2; min-height: 160px; }
  .tele, .feed { grid-column: span 6; }
}
@media (max-width: 760px) {
  .bento { grid-template-columns: 1fr; }
  .hero, .kpi, .chart, .tele, .books, .feed { grid-column: 1 / -1; }
  .hero .big { font-size: 56px; }
  .chrome, .chrome-ring { width: 88px; height: 88px; right: 18px; top: 18px; }
  .brow { grid-template-columns: 32px minmax(0, 1fr) 74px 60px; }
  .brow .bar { display: none; }
  .tele .body { flex-direction: column; align-items: stretch; }
  .ring { align-self: center; }
  .books { padding: 18px 14px 10px; }
  .chart .nums .hint { display: none; }
}
</style>