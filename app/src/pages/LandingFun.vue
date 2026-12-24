<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import baseCss from './landing-fun/landing.css?raw'
import galaCss from './landing-fun/gala.css?raw'
import { initLanding } from './landing-fun/landing'

/* 神也背单词 · 官网落地页（纸白 ⇄ 整活 二合一，由右上角开关原地切换并记住选择） */

const root = ref<HTMLElement | null>(null)
const fun = ref(false)

let baseStyle: HTMLStyleElement | null = null
let galaStyle: HTMLStyleElement | null = null
let cleanup: (() => void) | null = null
let prevColorScheme = ''
const metaEl = document.querySelector('meta[name="theme-color"]')
const prevThemeColor = metaEl ? metaEl.getAttribute('content') || '' : ''

function ensureBase() {
  if (baseStyle) return
  baseStyle = document.createElement('style')
  baseStyle.id = 'landing-base-css'
  baseStyle.textContent = baseCss
  document.head.appendChild(baseStyle)
}

function applyMode(next: boolean, persist = false) {
  fun.value = next
  if (next) {
    if (!galaStyle) {
      galaStyle = document.createElement('style')
      galaStyle.id = 'landing-gala-css'
      galaStyle.textContent = galaCss
      document.head.appendChild(galaStyle)
    }
  } else if (galaStyle) {
    galaStyle.remove()
    galaStyle = null
  }
  document.documentElement.classList.toggle('gala', next)
  if (metaEl) metaEl.setAttribute('content', next ? '#0a0a0d' : '#f6f1e4')
  if (persist) {
    try {
      localStorage.setItem('landing-mode', next ? 'fun' : 'paper')
    } catch {
      /* 隐私模式忽略 */
    }
  }
}

const isFun = () => document.documentElement.classList.contains('gala')

/* 在首次渲染前就注入纸白样式与已保存的模式，避免闪烁 */
ensureBase()
let initialFun = false
try {
  initialFun = localStorage.getItem('landing-mode') === 'fun'
} catch {
  /* 隐私模式忽略 */
}
prevColorScheme = document.documentElement.style.colorScheme
applyMode(initialFun, false)

onMounted(() => {
  document.documentElement.style.colorScheme = 'light'
  if (root.value) cleanup = initLanding(root.value, { isFun, applyMode })
})

onBeforeUnmount(() => {
  if (cleanup) cleanup()
  cleanup = null
  if (baseStyle) { baseStyle.remove(); baseStyle = null }
  if (galaStyle) { galaStyle.remove(); galaStyle = null }
  document.documentElement.classList.remove('gala', 'rm')
  if (metaEl) metaEl.setAttribute('content', prevThemeColor || '#F5F1E8')
  document.documentElement.style.colorScheme = prevColorScheme
})
</script>

<template>
  <div ref="root" class="lf-root">
    <!-- SVG 滤镜：果冻 #goo / 毛边印章 #rough -->
    <svg class="defs" aria-hidden="true" focusable="false">
      <defs>
        <filter id="goo" x="-30%" y="-30%" width="160%" height="160%" color-interpolation-filters="sRGB">
          <feGaussianBlur in="SourceGraphic" stdDeviation="7" result="b" />
          <feColorMatrix in="b" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 20 -8" result="g" />
          <feBlend in="SourceGraphic" in2="g" result="g2" />
          <feComposite in="g2" in2="SourceGraphic" operator="over" />
        </filter>
        <filter id="rough" x="-20%" y="-20%" width="140%" height="140%">
          <feTurbulence type="fractalNoise" baseFrequency=".055" numOctaves="2" seed="7" result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="7" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </defs>
    </svg>

    <div class="readbar" aria-hidden="true"><i id="readbar"></i></div>

    <!-- 自定义印章光标 -->
    <div class="cursor" id="cursor" aria-hidden="true">神</div>

    <!-- ═══ 导航 ═══ -->
    <nav class="gnav" id="gnav">
      <a class="gbrand" href="#top" aria-label="神也背单词">
        <svg viewBox="0 0 30 30" fill="none" aria-hidden="true"><path d="M15 1l2.6 11.4L29 15l-11.4 2.6L15 29l-2.6-11.4L1 15l11.4-2.6L15 1z" fill="currentColor" /></svg>
        <span>神也背单词</span>
      </a>
      <div class="glinks">
        <a href="#meaning">关于</a>
        <a href="#ess">三件小事</a>
        <a href="#shelf">词书</a>
        <a href="#game">翻开</a>
        <a href="#ascend">成神之路</a>
      </div>
      <div class="gright">
        <div class="sw-wrap" title="纸白 ⇄ 整活">
          <span class="sw-lbl" id="swPaper">纸白</span>
          <label class="theme-switch" aria-label="纸白与整活模式切换">
            <input type="checkbox" class="theme-switch__checkbox" id="funSwitch" :checked="fun" />
            <div class="theme-switch__container" id="swContainer">
              <div class="theme-switch__clouds"></div>
              <div class="theme-switch__stars-container" aria-hidden="true">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 144 55" fill="none"><path fill-rule="evenodd" clip-rule="evenodd" d="M135.831 3.00688C135.055 3.85027 134.111 4.29946 133 4.35447C134.111 4.40947 135.055 4.85867 135.831 5.71123C136.607 6.55462 136.996 7.56303 136.996 8.72727C136.996 7.95722 137.172 7.25134 137.525 6.59129C137.886 5.93124 138.372 5.39954 138.98 5.00535C139.598 4.60199 140.268 4.39114 141 4.35447C139.88 4.2903 138.936 3.85027 138.16 3.00688C137.384 2.16348 136.996 1.16425 136.996 0C136.996 1.16425 136.607 2.16348 135.831 3.00688ZM31 23.3545C32.1114 23.2995 33.0551 22.8503 33.8313 22.0069C34.6075 21.1635 34.9956 20.1642 34.9956 19C34.9956 20.1642 35.3837 21.1635 36.1599 22.0069C36.9361 22.8503 37.8798 23.2903 39 23.3545C38.2679 23.3911 37.5976 23.602 36.9802 24.0053C36.3716 24.3995 35.8864 24.9312 35.5248 25.5913C35.172 26.2513 34.9956 26.9572 34.9956 27.7273C34.9956 26.563 34.6075 25.5546 33.8313 24.7112C33.0551 23.8587 32.1114 23.4095 31 23.3545ZM0 36.3545C1.11136 36.2995 2.05513 35.8503 2.83131 35.0069C3.6075 34.1635 3.99559 33.1642 3.99559 32C3.99559 33.1642 4.38368 34.1635 5.15987 35.0069C5.93605 35.8503 6.87982 36.2903 8 36.3545C7.26792 36.3911 6.59757 36.602 5.98015 37.0053C5.37155 37.3995 4.88644 37.9312 4.52481 38.5913C4.172 39.2513 3.99559 39.9572 3.99559 40.7273C3.99559 39.563 3.6075 38.5546 2.83131 37.7112C2.05513 36.8587 1.11136 36.4095 0 36.3545ZM56.8313 24.0069C56.0551 24.8503 55.1114 25.2995 54 25.3545C55.1114 25.4095 56.0551 25.8587 56.8313 26.7112C57.6075 27.5546 57.9956 28.563 57.9956 29.7273C57.9956 28.9572 58.172 28.2513 58.5248 27.5913C58.8864 26.9312 59.3716 26.3995 59.9802 26.0053C60.5976 25.602 61.2679 25.3911 62 25.3545C60.8798 25.2903 59.9361 24.8503 59.1599 24.0069C58.3837 23.1635 57.9956 22.1642 57.9956 21C57.9956 22.1642 57.6075 23.1635 56.8313 24.0069ZM81 25.3545C82.1114 25.2995 83.0551 24.8503 83.8313 24.0069C84.6075 23.1635 84.9956 22.1642 84.9956 21C84.9956 22.1642 85.3837 23.1635 86.1599 24.0069C86.9361 24.8503 87.8798 25.2903 89 25.3545C88.2679 25.3911 87.5976 25.602 86.9802 26.0053C86.3716 26.3995 85.8864 26.9312 85.5248 27.5913C85.172 28.2513 84.9956 28.9572 84.9956 29.7273C84.9956 28.563 84.6075 27.5546 83.8313 26.7112C83.0551 25.8587 82.1114 25.4095 81 25.3545ZM136 36.3545C137.111 36.2995 138.055 35.8503 138.831 35.0069C139.607 34.1635 139.996 33.1642 139.996 32C139.996 33.1642 140.384 34.1635 141.16 35.0069C141.936 35.8503 142.88 36.2903 144 36.3545C143.268 36.3911 142.598 36.602 141.98 37.0053C141.372 37.3995 140.886 37.9312 140.525 38.5913C140.172 39.2513 139.996 39.9572 139.996 40.7273C139.996 39.563 139.607 38.5546 138.831 37.7112C138.055 36.8587 137.111 36.4095 136 36.3545ZM101.831 49.0069C101.055 49.8503 100.111 50.2995 99 50.3545C100.111 50.4095 101.055 50.8587 101.831 51.7112C102.607 52.5546 102.996 53.563 102.996 54.7273C102.996 53.9572 103.172 53.2513 103.525 52.5913C103.886 51.9312 104.372 51.3995 104.98 51.0053C105.598 50.602 106.268 50.3911 107 50.3545C105.88 50.2903 104.936 49.8503 104.16 49.0069C103.384 48.1635 102.996 47.1642 102.996 46C102.996 47.1642 102.607 48.1635 101.831 49.0069Z" fill="currentColor" /></svg>
              </div>
              <div class="theme-switch__circle-container">
                <div class="theme-switch__sun-moon-container">
                  <div class="theme-switch__moon"></div>
                </div>
              </div>
            </div>
          </label>
          <span class="sw-lbl" id="swFun">整活</span>
        </div>
        <router-link class="nav-cta" to="/shelf">翻开书 →</router-link>
      </div>
    </nav>

    <main id="top">
      <!-- ═══ 01 封面 ═══ -->
      <section class="hero" id="hero">
        <div class="wrap hero-grid">
          <div class="hero-copy">
            <div class="kicker rv">整活卷 · 第二人格 <b>VOL.01</b></div>
            <h1 class="rv d1"><span id="titleTxt">神也背单词</span></h1>
            <p class="hero-sub rv d2"><span class="type" id="typeSub" data-text="给中文备考者的极简背词工具。没有打卡、没有每日目标，只有词书与十词一组，翻开就背。"></span></p>
            <div class="hero-cta rv d2">
              <span class="goo-wrap">
                <i class="goo" aria-hidden="true"><i></i><i></i></i>
                <router-link class="btn jelly" to="/shelf">现在就试试 <span>→</span></router-link>
              </span>
            </div>
            <div class="hero-stats rv d3" aria-label="词书 5 本在架 · 字库 6,766 词条 · 十词一组">
              <div class="stat"><span class="k">BOOKS</span><div class="v"><span class="flap" id="flapBooks"></span><em>本在架</em></div></div>
              <div class="stat"><span class="k">WORDS</span><div class="v"><span class="flap" id="flapWords"></span><em>词条</em></div></div>
              <div class="stat"><span class="k">GROUP</span><div class="v"><span class="flap" id="flapGroup"></span></div></div>
            </div>
            <div class="hero-cue rv d3"><span>↓</span> 往下滚，别怕 · 点哪儿都会盖章</div>
          </div>

          <div class="hero-art rv d1">
            <div class="frame" id="frame">
              <video id="heroVid" src="/landing/hero.mp4" poster="/landing/hero-poster.jpg" muted autoplay loop playsinline preload="auto" aria-label="黑白动漫少年举起圆牌：神也背单词"></video>
              <div class="halftone" aria-hidden="true"></div>
              <div class="dm" id="dm" aria-hidden="true"></div>
              <div class="frame-tag">第 1 话 · 神也亲自下海</div>
              <div class="frame-sub">FIG.1 — 无音频 · 纯氛围</div>
            </div>
            <div class="tags" style="margin-top:16px">
              <span class="tagx"><b>NEW01</b> 错版丝网印刷</span>
              <span class="tagx red"><b>NEW02</b> 弹幕层</span>
              <span class="tagx blue"><b>NEW04</b> Split-flap 翻牌</span>
              <span class="tagx paper"><b>NEW07</b> 乱码解码</span>
            </div>
          </div>
        </div>
      </section>

      <!-- ═══ 02 宣言 ═══ -->
      <section class="sec manifesto" id="meaning">
        <div class="wrap">
          <div class="mark rv"><b>01</b>关于 · Why god also memorizes</div>
          <div class="bubble rv" id="bubble">
            <p class="q1">背单词不该是<span class="rn" id="rnWord">一件<em>苦差事</em>。<svg class="rn-svg" viewBox="0 0 240 100" preserveAspectRatio="none" aria-hidden="true"><path d="M16,54 C20,18 148,6 214,28 C240,40 228,80 152,91 C82,101 8,86 20,46" pathLength="1" /></svg></span></p>
            <p class="q2"><span id="quoteType"></span><i class="tcaret" id="qCaret"></i></p>
            <div class="bubble-sign">—— 神也背单词 · 卷首语</div>
          </div>
          <div class="creed3">
            <div class="chip3 rv"><b>A</b><h4>极简，是一种尊重</h4><p>没有冗余目标与打卡焦虑，把注意力还给词本身。</p></div>
            <div class="chip3 rv d1"><b>B</b><h4>十词一组，恰到好处</h4><p>按词书随机抽取，一组即一段旅程，不压垮也不敷衍。</p></div>
            <div class="chip3 rv d2"><b>C</b><h4>读得进去，才记得住</h4><p>纸白温润、夜航沉静，排版为长时间阅读而设计。</p></div>
          </div>
        </div>
        <div class="mq" aria-hidden="true">
          <div class="mq-row"><span>没有打卡 ✦ 没有每日目标 ✦ 没有遗忘曲线 ✦ 翻开就背 ✦ 没有打卡 ✦ 没有每日目标 ✦ 没有遗忘曲线 ✦ 翻开就背 ✦ </span></div>
          <div class="mq-row rev"><span>十词一组 ✦ 标熟永不再见 ✦ 先过只逃本轮 ✦ 收藏是另一条路 ✦ 十词一组 ✦ 标熟永不再见 ✦ 先过只逃本轮 ✦ 收藏是另一条路 ✦ </span></div>
        </div>
      </section>

      <!-- ═══ 03 三件小事 · 横向分镜 ═══ -->
      <section class="ess" id="ess">
        <div class="ess-sticky">
          <div class="ess-head">
            <div>
              <div class="mark"><b>02</b>特征 · Essentials</div>
              <h2>三件小事，让背词<em>轻盈</em>起来</h2>
            </div>
            <div class="ess-hint">
              <span>横着翻 →</span>
              <div class="ess-dots" id="essDots"><i class="on"></i><i></i><i></i></div>
            </div>
          </div>
          <div class="ess-view">
            <div class="ess-track" id="essTrack">
              <article class="panel">
                <div class="panel-in">
                  <div class="p-txt">
                    <div class="p-no">01</div>
                    <small>Ten words a set</small>
                    <h3>十词一组 · 随机抽取</h3>
                    <p>按当前词书随机抽 10 个词为一组，<b>不按遗忘曲线、不设每日目标</b>。最后一组可能不足十词，照样翻开就背。</p>
                  </div>
                  <div class="p-vis">
                    <div class="vis-cap"><span>GROUP · 10 WORDS</span><span>本组随机</span></div>
                    <div class="slips2">
                      <span>abandon</span><span class="stamped">abstract</span><span>acquire</span><span>allocate</span><span>ambiguous</span>
                      <span>analyze</span><span class="stamped">advocate</span><span>apparent</span><span>analogy</span><span>anticipate</span>
                    </div>
                    <p class="vis-note">十张词卡 = 一组。盖了「熟」的两个，下一轮不再出现。</p>
                  </div>
                </div>
              </article>
              <article class="panel">
                <div class="panel-in">
                  <div class="p-txt">
                    <div class="p-no">02</div>
                    <small>Three markings</small>
                    <h3>标熟 · 先过 · 收藏</h3>
                    <p>认识了就<b>标熟</b>，永不再见；临时跳过用<b>先过</b>，只跳本轮；喜欢的收进<b>私人词书</b>。三种状态，各得其所。</p>
                  </div>
                  <div class="p-vis">
                    <div class="vis-cap"><span>MARKINGS</span><span>三种状态</span></div>
                    <div class="stamps3">
                      <span class="st s1">标熟 ✓</span><span class="st s2">先过 →</span><span class="st s3">收藏 ☆</span>
                    </div>
                    <p class="vis-note">标熟永不再见；先过只逃本轮，下轮还来；收藏是另一条路。</p>
                  </div>
                </div>
              </article>
              <article class="panel">
                <div class="panel-in">
                  <div class="p-txt">
                    <div class="p-no">03</div>
                    <small>Dual phonetics</small>
                    <h3>英美双音 · 在线朗读</h3>
                    <p>英美音标同时呈现，点击喇叭即可朗读。<b>音频由服务端提供，需要联网加载。</b></p>
                  </div>
                  <div class="p-vis">
                    <div class="vis-cap"><span>PRONUNCIATION</span><span>UK / US</span></div>
                    <div class="pron-card">
                      <div><b>ephemeral</b><span>UK /ɪˈfem.ər.əl/　US /ɪˈfem.ɚ.əl/</span></div>
                      <button class="spk" id="spk3" type="button" aria-label="朗读示例"><svg viewBox="0 0 24 24"><path d="M5 10v4h3l4 3V7l-4 3z" /><path d="M16 9a4 4 0 0 1 0 6" /></svg></button>
                    </div>
                    <p class="vis-note">点一下喇叭就能听，英美双音同时摆在眼前。</p>
                  </div>
                </div>
              </article>
            </div>
          </div>
        </div>
      </section>

      <!-- ═══ 04 五本书 · 3D 旋转圆环 ═══ -->
      <section class="sec shelfsec" id="shelf">
        <div class="wrap">
          <div class="sec-head">
            <div>
              <div class="mark rv"><b>03</b>词书 · The Shelf</div>
              <h2 class="rv d1">五本书，<br />一条<em>成神</em>路</h2>
            </div>
            <div class="sec-side">5 BOOKS ON SHELF · 6,766 WORDS<br />拖动 / 滚轮 / 方向键 · 自己转
              <div class="tags" style="justify-content:flex-end">
                <span class="tagx"><b>NEW08</b> 3D 旋转圆环</span>
                <span class="tagx red"><b>NEW04</b> 神谕翻牌</span>
              </div>
            </div>
          </div>

          <div class="ring-zone rv d1">
            <div class="ring-wrap" id="ringWrap" tabindex="0" aria-label="五本词书旋转圆环：拖动、按钮或方向键切换">
              <div class="ring" id="ring"></div>
            </div>
            <div class="ring-ctl">
              <button class="r-arrow" id="ringPrev" type="button" aria-label="上一本">‹</button>
              <div class="r-dots" id="ringDots"></div>
              <button class="r-arrow" id="ringNext" type="button" aria-label="下一本">›</button>
            </div>
            <div class="ring-meta">
              <div class="rm-main">
                <b id="ringName">高考大纲</b><span id="ringAlias">三年苦修</span><em id="ringCount">3,678 词 · 难度 4</em>
              </div>
              <div class="oracle">
                <div class="oracle-flap" id="oracleFlap" aria-hidden="true"></div>
                <button class="btn sm" id="oracleBtn" type="button">神谕选书</button>
                <span class="oracle-say" id="oracleSay">不知道背哪本？让神替你选</span>
              </div>
            </div>
            <div style="margin-top:14px;display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap">
              <router-link class="btn jelly" id="ringCta" to="/shelf">翻开这本书 <span>→</span></router-link>
              <span class="ess-hint">五本书共 6,766 个不重复词条 · 全是你考纲里的真词</span>
            </div>
          </div>
        </div>
      </section>

      <!-- ═══ 05 翻开 · 5 秒试背 ═══ -->
      <section class="sec game-sec" id="game">
        <div class="wrap game-grid">
          <div class="game-copy">
            <div class="mark rv"><b>04</b>翻开 · 5 秒试背</div>
            <h2 class="rv d1">翻开，先<br /><em>背 5 秒</em></h2>
            <p class="rv d2">5 张真实词卡。点一下翻面看释义，按住往右甩是<b>标熟</b>，往左甩是<b>先过</b>——甩完看成绩。真正的十词一组，也就这么回事。</p>
            <ul class="game-points rv d2">
              <li>点一下卡片：翻面看中文释义</li>
              <li>按住卡片左右甩：松手飞出去（带惯性）</li>
              <li>懒得甩？下面三个按钮一样能点</li>
              <li>5 张清完出成绩单，不记名、不打卡</li>
            </ul>
            <div class="tags rv d2" style="margin-top:22px">
              <span class="tagx"><b>NEW09</b> 惯性甩卡</span>
              <span class="tagx blue"><b>NEW06</b> 3D 翻面</span>
              <span class="tagx paper"><b>交互</b> 5 秒试背</span>
            </div>
          </div>

          <div class="rv d1">
            <div class="g-stage" id="gStage">
              <div class="g-hud">
                <span>剩余 <b id="gLeft">5</b> / 5</span>
                <span>标熟 <b id="gKnown">0</b></span>
                <span>先过 <b id="gSkip">0</b></span>
                <span>用时 <b id="gTime">0.0</b>s</span>
              </div>
              <div class="g-deck" id="gDeck"></div>
              <div class="g-acts">
                <button type="button" class="gbtn skip" id="gBtnSkip">← 先过</button>
                <button type="button" class="gbtn flip" id="gBtnFlip">翻面 ⟲</button>
                <button type="button" class="gbtn know" id="gBtnKnow">标熟 ✓ →</button>
              </div>
              <div class="g-end" id="gEnd" aria-live="polite">
                <div class="g-end-in">
                  <b class="g-end-t">清完了！</b>
                  <p id="gEndTxt">标熟 0 · 先过 0 · 用时 0.0 秒</p>
                  <div class="g-end-acts">
                    <button type="button" class="btn sm ghost" id="gAgain">再玩一遍</button>
                    <router-link class="btn sm" to="/shelf">去背真的十词一组 →</router-link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- ═══ 06 成神之路 ═══ -->
      <section class="finale" id="ascend">
        <div class="wrap">
          <div class="finale-card rv">
            <div class="mark"><b>06</b>成神之路 · Ascend</div>
            <h2>开始你的<br /><em>成神之路</em></h2>
            <p>不需要准备，不需要承诺。选一本词书，翻开第一组十词。</p>
            <router-link class="cta" data-magnetic to="/shelf">现在就试试 <span class="a">→</span></router-link>
            <div class="finale-links">
              <router-link to="/shelf">先看看里面有什么</router-link>
              <a href="#game">回到翻开那一页</a>
            </div>
          </div>
        </div>
      </section>
    </main>

    <footer class="foot">
      <div class="wrap foot-row">
        <div>
          <div class="gbrand">
            <svg viewBox="0 0 30 30" fill="none" aria-hidden="true"><path d="M15 1l2.6 11.4L29 15l-11.4 2.6L15 29l-2.6-11.4L1 15l11.4-2.6L15 1z" fill="currentColor" /></svg>
            <span>神也背单词</span>
          </div>
          <small>神也背单词 · 开关组件改编自 Uiverse「Switch by Galahhad」(MIT)</small>
        </div>
        <div class="foot-links">
          <a href="http://godalsoword.top/wiki/" target="_blank" rel="noopener">星河设定集</a>
          <a href="https://github.com/WxhnQuXihe/Quick-Word-Memorization" target="_blank" rel="noopener">GitHub</a>
        </div>
      </div>
    </footer>

    <div class="toast" id="toast" role="status" aria-live="polite"></div>

    <!-- 减少动态效果提示条（系统开启 reduce 且未强制全开时出现） -->
    <div class="fx-bar" id="fxBar" role="status">
      <span><b>检测到系统开启了「减少动态效果」</b>，浏览器把本页动效降级了——点一下全部开回来：弹幕、乱码、盖章、翻牌、整活事件。</span>
      <button type="button" id="fxForce">开启全部特效</button>
    </div>
  </div>
</template>