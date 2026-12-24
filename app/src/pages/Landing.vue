<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'
import LandingLab from './LandingLab.vue'
import LandingFun from './LandingFun.vue'

/* 神也背单词 · 官网落地页
 * 白天 = 纸白卷（LandingLab = landing-lab 原版：16 个动效）
 * 夜间 = 整活卷（LandingFun = 午夜黑金 Midnight Gala）
 * 右上角开关原地圆形擦除切换，选择记在 localStorage['landing-mode']，默认纸白。 */

type Mode = 'paper' | 'fun'

function readMode(): Mode {
  try {
    return localStorage.getItem('landing-mode') === 'fun' ? 'fun' : 'paper'
  } catch {
    return 'paper'
  }
}

const mode = ref<Mode>(readMode())

let wipeEl: HTMLDivElement | null = null
let wipeTimer = 0
let wipeClean = 0

function reduced(): boolean {
  try {
    const rm = matchMedia('(prefers-reduced-motion: reduce)').matches
    const forced = document.documentElement.classList.contains('force-motion') ||
      document.documentElement.classList.contains('force-fx')
    return rm && !forced
  } catch {
    return false
  }
}

function switchTo(next: Mode, ev?: Event) {
  if (next === mode.value) return
  const persist = () => {
    try { localStorage.setItem('landing-mode', next) } catch { /* 隐私模式忽略 */ }
  }
  const commit = () => { mode.value = next; persist() }

  /* 圆形擦除的圆心：优先用事件坐标，其次取开关中心 */
  const me = ev as MouseEvent | undefined
  let x = me && typeof me.clientX === 'number' && me.clientX > 0 ? me.clientX : -1
  let y = me && typeof me.clientY === 'number' && me.clientY > 0 ? me.clientY : -1
  if (x < 0 || y < 0) {
    const box = document.getElementById('swContainer')
    const r = box ? box.getBoundingClientRect() : null
    x = r ? r.left + r.width / 2 : window.innerWidth - 60
    y = r ? r.top + r.height / 2 : 40
  }

  if (wipeEl) { wipeEl.remove(); wipeEl = null }
  clearTimeout(wipeTimer)
  clearTimeout(wipeClean)

  if (reduced() || !document.body.animate) { commit(); return }

  const w = document.createElement('div')
  w.className = 'landing-wipe'
  w.style.setProperty('--lx', x + 'px')
  w.style.setProperty('--ly', y + 'px')
  w.style.background = next === 'fun' ? '#0a0a0d' : '#f2ecdf'
  document.body.appendChild(w)
  wipeEl = w
  const drop = () => { if (wipeEl === w) wipeEl = null; w.remove() }
  w.addEventListener('animationend', drop, { once: true })
  wipeTimer = window.setTimeout(commit, 440)
  wipeClean = window.setTimeout(drop, 900)
}

onBeforeUnmount(() => {
  clearTimeout(wipeTimer)
  clearTimeout(wipeClean)
  if (wipeEl) { wipeEl.remove(); wipeEl = null }
})
</script>

<template>
  <LandingLab v-if="mode === 'paper'" @to-fun="switchTo('fun', $event)" />
  <LandingFun v-else @to-paper="switchTo('paper', $event)" />
</template>

<style>
.landing-wipe {
  position: fixed;
  inset: 0;
  z-index: 10000;
  pointer-events: none;
  animation: landingWipe 0.5s ease forwards;
}
@keyframes landingWipe {
  from { clip-path: circle(0% at var(--lx, 50%) var(--ly, 6%)); }
  to { clip-path: circle(150% at var(--lx, 50%) var(--ly, 6%)); }
}
</style>