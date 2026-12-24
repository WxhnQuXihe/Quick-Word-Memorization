<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import labCss from './landing-lab/lab.css?raw'
import { initLab } from './landing-lab/lab'

/* 神也背单词 · 官网落地页（纸白卷 = landing-lab 原版：16 个动效 + 讲义面板）
 * 右上角开关拨到「整活」→ 由外层 Landing.vue 圆形擦除切到 LandingFun（午夜黑金）。 */

const emit = defineEmits<{ (e: 'toFun', ev: Event): void }>()
const router = useRouter()
const root = ref<HTMLElement | null>(null)

let labStyle: HTMLStyleElement | null = null
let cleanup: (() => void) | null = null
let prevTheme = ''
const metaEl = document.querySelector('meta[name="theme-color"]')
const prevThemeColor = metaEl ? metaEl.getAttribute('content') || '' : ''

/* 首帧前就注入样式并锁定纸白主题，避免闪烁 / 被系统暗色主题带偏 */
if (!document.getElementById('landing-lab-css')) {
  labStyle = document.createElement('style')
  labStyle.id = 'landing-lab-css'
  labStyle.textContent = labCss
  document.head.appendChild(labStyle)
}
prevTheme = document.documentElement.dataset.theme || ''
document.documentElement.dataset.theme = 'day'
if (metaEl) metaEl.setAttribute('content', '#f2ecdf')

onMounted(() => {
  if (root.value) {
    cleanup = initLab(root.value, {
      toFun: (ev) => emit('toFun', ev),
      toAdmin: () => router.push('/login')
    })
  }
})

onBeforeUnmount(() => {
  if (cleanup) cleanup()
  cleanup = null
  const st = document.getElementById('landing-lab-css')
  if (st) st.remove()
  labStyle = null
  document.documentElement.dataset.theme = prevTheme
  document.documentElement.classList.remove('show-fx', 'force-motion')
  if (metaEl) metaEl.setAttribute('content', prevThemeColor || '#F5F1E8')
})
</script>

<template>
  <div ref="root" class="ll-root">

<div class="readbar" aria-hidden="true"><i id="readbar"></i></div>


<nav class="nav" id="nav">
  <a class="brand" href="#top" aria-label="神也背单词">
    <svg viewBox="0 0 30 30" fill="none" aria-hidden="true"><path d="M15 1l2.6 11.4L29 15l-11.4 2.6L15 29l-2.6-11.4L1 15l11.4-2.6L15 1z" fill="currentColor"/></svg>
    <span>神也背单词</span>
  </a>
  <div class="nav-links">
    <a href="#meaning">关于</a>
    <a href="#essentials">三件小事</a>
    <a href="#shelf">词书</a>
    <a href="#book">翻开</a>
  </div>
  <div class="nav-right">
    <span class="nav-edition">PAPER EDITION · 纸白卷</span>
    <div class="sw-wrap" title="纸白 ⇄ 整活">
      <span class="sw-lbl on" id="swPaper">纸白</span>
      <label class="theme-switch" id="theme-btn" aria-label="纸白与整活模式切换">
        <input type="checkbox" class="theme-switch__checkbox" id="funSwitch">
        <div class="theme-switch__container" id="swContainer">
          <div class="theme-switch__clouds"></div>
          <div class="theme-switch__stars-container" aria-hidden="true">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 144 55" fill="none"><path fill-rule="evenodd" clip-rule="evenodd" d="M135.831 3.00688C135.055 3.85027 134.111 4.29946 133 4.35447C134.111 4.40947 135.055 4.85867 135.831 5.71123C136.607 6.55462 136.996 7.56303 136.996 8.72727C136.996 7.95722 137.172 7.25134 137.525 6.59129C137.886 5.93124 138.372 5.39954 138.98 5.00535C139.598 4.60199 140.268 4.39114 141 4.35447C139.88 4.2903 138.936 3.85027 138.16 3.00688C137.384 2.16348 136.996 1.16425 136.996 0C136.996 1.16425 136.607 2.16348 135.831 3.00688ZM31 23.3545C32.1114 23.2995 33.0551 22.8503 33.8313 22.0069C34.6075 21.1635 34.9956 20.1642 34.9956 19C34.9956 20.1642 35.3837 21.1635 36.1599 22.0069C36.9361 22.8503 37.8798 23.2903 39 23.3545C38.2679 23.3911 37.5976 23.602 36.9802 24.0053C36.3716 24.3995 35.8864 24.9312 35.5248 25.5913C35.172 26.2513 34.9956 26.9572 34.9956 27.7273C34.9956 26.563 34.6075 25.5546 33.8313 24.7112C33.0551 23.8587 32.1114 23.4095 31 23.3545ZM0 36.3545C1.11136 36.2995 2.05513 35.8503 2.83131 35.0069C3.6075 34.1635 3.99559 33.1642 3.99559 32C3.99559 33.1642 4.38368 34.1635 5.15987 35.0069C5.93605 35.8503 6.87982 36.2903 8 36.3545C7.26792 36.3911 6.59757 36.602 5.98015 37.0053C5.37155 37.3995 4.88644 37.9312 4.52481 38.5913C4.172 39.2513 3.99559 39.9572 3.99559 40.7273C3.99559 39.563 3.6075 38.5546 2.83131 37.7112C2.05513 36.8587 1.11136 36.4095 0 36.3545ZM56.8313 24.0069C56.0551 24.8503 55.1114 25.2995 54 25.3545C55.1114 25.4095 56.0551 25.8587 56.8313 26.7112C57.6075 27.5546 57.9956 28.563 57.9956 29.7273C57.9956 28.9572 58.172 28.2513 58.5248 27.5913C58.8864 26.9312 59.3716 26.3995 59.9802 26.0053C60.5976 25.602 61.2679 25.3911 62 25.3545C60.8798 25.2903 59.9361 24.8503 59.1599 24.0069C58.3837 23.1635 57.9956 22.1642 57.9956 21C57.9956 22.1642 57.6075 23.1635 56.8313 24.0069ZM81 25.3545C82.1114 25.2995 83.0551 24.8503 83.8313 24.0069C84.6075 23.1635 84.9956 22.1642 84.9956 21C84.9956 22.1642 85.3837 23.1635 86.1599 24.0069C86.9361 24.8503 87.8798 25.2903 89 25.3545C88.2679 25.3911 87.5976 25.602 86.9802 26.0053C86.3716 26.3995 85.8864 26.9312 85.5248 27.5913C85.172 28.2513 84.9956 28.9572 84.9956 29.7273C84.9956 28.563 84.6075 27.5546 83.8313 26.7112C83.0551 25.8587 82.1114 25.4095 81 25.3545ZM136 36.3545C137.111 36.2995 138.055 35.8503 138.831 35.0069C139.607 34.1635 139.996 33.1642 139.996 32C139.996 33.1642 140.384 34.1635 141.16 35.0069C141.936 35.8503 142.88 36.2903 144 36.3545C143.268 36.3911 142.598 36.602 141.98 37.0053C141.372 37.3995 140.886 37.9312 140.525 38.5913C140.172 39.2513 139.996 39.9572 139.996 40.7273C139.996 39.563 139.607 38.5546 138.831 37.7112C138.055 36.8587 137.111 36.4095 136 36.3545ZM101.831 49.0069C101.055 49.8503 100.111 50.2995 99 50.3545C100.111 50.4095 101.055 50.8587 101.831 51.7112C102.607 52.5546 102.996 53.563 102.996 54.7273C102.996 53.9572 103.172 53.2513 103.525 52.5913C103.886 51.9312 104.372 51.3995 104.98 51.0053C105.598 50.602 106.268 50.3911 107 50.3545C105.88 50.2903 104.936 49.8503 104.16 49.0069C103.384 48.1635 102.996 47.1642 102.996 46C102.996 47.1642 102.607 48.1635 101.831 49.0069Z" fill="currentColor"></path></svg>
          </div>
          <div class="theme-switch__circle-container">
            <div class="theme-switch__sun-moon-container">
              <div class="theme-switch__moon">
                <div class="theme-switch__spot"></div><div class="theme-switch__spot"></div><div class="theme-switch__spot"></div>
              </div>
            </div>
          </div>
        </div>
      </label>
      <span class="sw-lbl" id="swFun">整活</span>
    </div>
    <a class="nav-ghost nav-icon nv-hide" href="https://github.com/WxhnQuXihe/Quick-Word-Memorization" target="_blank" rel="noopener" aria-label="GitHub 源码" title="GitHub 源码"><svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor" aria-hidden="true"><path d="M12 .5C5.65.5.5 5.65.5 12a11.5 11.5 0 0 0 7.86 10.92c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.53-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.78 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.84 1.19 3.1 0 4.42-2.7 5.4-5.26 5.68.41.35.78 1.05.78 2.12v3.14c0 .31.21.67.8.56A11.5 11.5 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z"/></svg></a>
    <router-link class="nav-cta"  to="/shelf">翻开书 <span>→</span></router-link>
  </div>
</nav>

<main>

<header class="hero" id="top">
  <div class="hero-ghost" id="hero-ghost" data-depth="-0.26" data-base="translate(-50%,-50%)" aria-hidden="true">神也背单词</div>
  <div class="wrap hero-grid">
    <div class="hero-copy" data-depth="0.05">
      <div class="kicker">Memorize · Ascend · Transcend</div>
      <h1 id="hero-title" aria-label="神也背单词">
        <span class="ln">神也</span>
        <span class="ln">背<i>单词</i></span>
        <span class="seal" aria-hidden="true">神</span>
      </h1>
      <p class="hero-sub">给中文备考者的极简背词工具。<b class="rn-underline" id="rn-underline">没有打卡、没有每日目标</b>，只有词书与十词一组，翻开就背。</p>
      <div class="hero-actions">
        <router-link class="cta" id="cta-hero" data-magnetic  to="/shelf">现在就试试 <span class="a">→</span></router-link>
        <a class="cta-text" href="#meaning">了解它是什么 <span>↓</span></a>
      </div>
      <div class="hero-meta">
        <div><span>词书</span><b><i class="num" data-to="5">5</i> 本在架</b></div>
        <div><span>字库</span><b><i class="num" data-to="6766">6,766</i> 词条</b></div>
        <div><span>分组</span><b>十词一组</b></div>
      </div>
      <div class="fx-chips hero-legend" aria-label="本屏生效的特效">
        <button class="fx-chip" type="button" data-fx="01"><b>FX 01</b><i>视差</i></button>
        <button class="fx-chip" type="button" data-fx="02"><b>FX 02</b><i>模糊渐显</i></button>
        <button class="fx-chip" type="button" data-fx="03"><b>FX 03</b><i>手绘划线</i></button>
        <button class="fx-chip" type="button" data-fx="07"><b>FX 07</b><i>数字滚动</i></button>
        <button class="fx-chip" type="button" data-fx="08"><b>FX 08</b><i>磁吸</i></button>
      </div>
    </div>
    <div class="plate-col">
      <figure class="plate" id="plate" data-depth="-0.14">
        <span class="plate-tag">PLATE 02 · 纸上山河</span>
        <img src="/landing/hero-peaks.jpg" alt="一本摊开的线装书上立起层层水墨远山，山间一轮朱砂红日与印章">
      </figure>
      <div class="exlibris" data-depth="0.22" data-base="rotate(-2.2deg)">
        <div class="ex-top"><span>EX LIBRIS</span>
          <svg viewBox="0 0 30 30" fill="none" aria-hidden="true"><path d="M15 1l2.6 11.4L29 15l-11.4 2.6L15 29l-2.6-11.4L1 15l11.4-2.6L15 1z" fill="currentColor"/></svg>
        </div>
        <h4>神也背单词</h4>
        <p>十词一组 · 翻开就背</p>
        <span class="stamp">藏</span>
      </div>
      <span class="side-note" data-depth="-0.08">神也背单词 · PAPER EDITION · MMXXVI</span>
    </div>
  </div>
  <div class="scroll-cue"><span>SCROLL</span><i></i></div>
</header>


<div class="ticker-wrap">
  <div class="ticker" aria-hidden="true">
    <div class="ticker-track">
      <span>翻开书，现在就开始<i>✦</i>十词一组，恰到好处<i>✦</i>不设每日目标<i>✦</i>纸白温润，夜航沉静<i>✦</i>标熟 · 先过 · 收藏<i>✦</i>英美双音，点一下就能听<i>✦</i></span>
      <span>翻开书，现在就开始<i>✦</i>十词一组，恰到好处<i>✦</i>不设每日目标<i>✦</i>纸白温润，夜航沉静<i>✦</i>标熟 · 先过 · 收藏<i>✦</i>英美双音，点一下就能听<i>✦</i></span>
    </div>
  </div>
  <div class="fx-chips" aria-label="本区生效的特效">
    <button class="fx-chip" type="button" data-fx="15"><b>FX 15</b><i>无限跑马灯 · 悬停暂停</i></button>
  </div>
</div>


<section class="sec manifesto" id="meaning">
  <canvas class="dots" id="dots" aria-hidden="true"></canvas>
  <div class="sec-chips">
    <div class="fx-chips" aria-label="本区生效的特效">
      <button class="fx-chip" type="button" data-fx="04"><b>FX 04</b><i>逐字点亮</i></button>
      <button class="fx-chip" type="button" data-fx="06"><b>FX 06</b><i>点阵光场</i></button>
      <button class="fx-chip" type="button" data-fx="05"><b>FX 05</b><i>可变字重</i></button>
      <button class="fx-chip" type="button" data-fx="16"><b>FX 16</b><i>滚动渐显</i></button>
    </div>
  </div>
  <div class="wrap">
    <div class="mark rv"><b>01</b>关于 · Why god also memorizes</div>
    <p class="quote" id="quote">背单词不该是<br>一件<span class="rn-circle" id="rn-circle">苦差事</span>。<em>翻开书，现在就开始，</em><br><span class="dim">让每一个词，</span><br>走成通往神明的台阶。</p>
    <div class="creed">
      <div class="rv"><span class="n">A — RESPECT</span><h4>极简，是一种尊重</h4><p>没有冗余目标与打卡焦虑，把注意力还给词本身。</p></div>
      <div class="rv d1"><span class="n">B — RHYTHM</span><h4>十词一组，恰到好处</h4><p>按词书随机抽取，一组即一段旅程，不压垮也不敷衍。</p></div>
      <div class="rv d2"><span class="n">C — PAPER</span><h4>读得进去，才记得住</h4><p>纸白温润、夜航沉静，排版为长时间阅读而设计。</p></div>
    </div>
    <div class="vf-wrap rv">
      <div class="vf-head"><span><b>VARIABLE FONT</b> · wght 200–900</span><span>移动鼠标，看每个字的字重随距离变化（闲置时自动起浪）</span></div>
      <div class="vf" id="vf" aria-label="翻开书，现在就开始">翻开书，现在就开始</div>
    </div>
  </div>
</section>


<section class="sec stacksec" id="essentials">
  <div class="wrap">
    <div class="sec-head">
      <div>
        <div class="mark rv"><b>02</b>特征 · Essentials</div>
        <h2 class="rv d1">三件小事，<br>让背词<em>轻盈</em>起来</h2>
      </div>
      <div class="sec-side">01 — 03 / ESSENTIALS<br><i>FX 09 · Scroll Stack</i>
        <div class="fx-chips" aria-label="本区生效的特效">
          <button class="fx-chip" type="button" data-fx="09"><b>FX 09</b><i>滚动堆叠</i></button>
          <button class="fx-chip" type="button" data-fx="16"><b>FX 16</b><i>滚动渐显</i></button>
        </div>
      </div>
    </div>

    <div class="stack" id="stack">
      <article class="stack-card" style="--i:0">
        <div class="sc-no">01</div>
        <div class="sc-txt">
          <small>Ten words a set</small>
          <h3>十词一组 · 随机抽取</h3>
          <p>按当前词书随机抽 10 个词为一组，<b>不按遗忘曲线、不设每日目标</b>。最后一组可能不足十词，照样翻开就背。</p>
        </div>
        <div class="sc-vis" aria-hidden="true">
          <div class="sv-cap"><span>GROUP · 10 WORDS</span><span>随机</span></div>
          <div class="slips">
            <span>abandon</span><span class="stamped">abstract</span><span>acquire</span><span>allocate</span><span>ambiguous</span>
            <span>analyze</span><span class="stamped">advocate</span><span>apparent</span><span>analogy</span><span>anticipate</span>
          </div>
          <div class="sv-note">十张词卡，翻开就是一组。盖了「熟」的两个，下一轮不再出现。</div>
        </div>
      </article>

      <article class="stack-card" style="--i:1">
        <div class="sc-no">02</div>
        <div class="sc-txt">
          <small>Three markings</small>
          <h3>标熟 · 先过 · 收藏</h3>
          <p>认识了就<b>标熟</b>，永不再见；临时跳过用<b>先过</b>，只跳本轮；喜欢的收进<b>私人词书</b>。三种状态，各得其所。</p>
        </div>
        <div class="sc-vis" aria-hidden="true">
          <div class="sv-cap"><span>MARKINGS</span><span>三种状态</span></div>
          <div class="stamps"><span class="s1">标熟 ✓</span><span class="s2">先过 →</span><span class="s3">收藏 ☆</span></div>
          <div class="sv-note">标熟永不再见；先过只逃本轮，下轮还来；收藏是另一条路。</div>
        </div>
      </article>

      <article class="stack-card" style="--i:2">
        <div class="sc-no">03</div>
        <div class="sc-txt">
          <small>Dual phonetics</small>
          <h3>英美双音 · 在线朗读</h3>
          <p>英美音标同时呈现，点击喇叭即可朗读。<b>音频由服务端提供，需要联网加载。</b></p>
        </div>
        <div class="sc-vis" aria-hidden="true">
          <div class="sv-cap"><span>PRONUNCIATION</span><span>UK / US</span></div>
          <div class="pron">
            <div class="pw"><b>ephemeral</b><span>UK /ɪˈfem.ər.əl/　US /ɪˈfem.ɚ.əl/</span></div>
            <div class="ring-btn"><svg viewBox="0 0 24 24"><path d="M5 10v4h3l4 3V7l-4 3z"/><path d="M16 9a4 4 0 0 1 0 6"/></svg></div>
          </div>
          <div class="sv-note">点一下喇叭就能听，英美双音同时摆在眼前。</div>
        </div>
      </article>
    </div>
  </div>
</section>


<section class="sec shelfsec" id="shelf">
  <div class="wrap">
    <div class="sec-head">
      <div>
        <div class="mark rv"><b>03</b>词书 · The Shelf</div>
        <h2 class="rv d1">五本书，<br>一条<em>成神</em>路</h2>
      </div>
      <div class="sec-side">5 BOOKS ON SHELF · 6,766 WORDS<br><i>FX 10 · 3D Coverflow</i>
        <div class="fx-chips" aria-label="本区生效的特效">
          <button class="fx-chip" type="button" data-fx="10"><b>FX 10</b><i>3D 封面流 · 可拖动</i></button>
        </div>
      </div>
    </div>

    <div class="cf rv" id="cf">
      <div class="cf-stage" id="cf-stage" tabindex="0" aria-label="词书封面流：拖动、点击两侧封面或按方向键切换">
        <div class="cf-card" data-name="高考大纲" data-alias="三年苦修" data-count="3,678 词" data-diff="难度 4" data-c="#3f5a4b">
          <div class="cover"><div class="cv-slip"><span class="cv-name">高考大纲</span><span class="cv-alias">三年苦修</span></div><span class="cv-seal">修</span><div class="cv-foot"><span>SHORTHAND · 01</span><span>3,678 WORDS</span></div></div>
        </div>
        <div class="cf-card" data-name="专升本英语" data-alias="凡人修仙传" data-count="3,555 词" data-diff="难度 5" data-c="#2e4560">
          <div class="cover"><div class="cv-slip"><span class="cv-name">专升本英语</span><span class="cv-alias">凡人修仙传</span></div><span class="cv-seal">凡</span><div class="cv-foot"><span>SHORTHAND · 02</span><span>3,555 WORDS</span></div></div>
        </div>
        <div class="cf-card" data-name="四级大纲" data-alias="四级渡劫" data-count="4,424 词" data-diff="难度 6" data-c="#8a3a2b">
          <div class="cover"><div class="cv-slip"><span class="cv-name">四级大纲</span><span class="cv-alias">四级渡劫</span></div><span class="cv-seal">劫</span><div class="cv-foot"><span>SHORTHAND · 03</span><span>4,424 WORDS</span></div></div>
        </div>
        <div class="cf-card" data-name="六级大纲" data-alias="六级飞升" data-count="5,518 词" data-diff="难度 7" data-c="#77552a">
          <div class="cover"><div class="cv-slip"><span class="cv-name">六级大纲</span><span class="cv-alias">六级飞升</span></div><span class="cv-seal">升</span><div class="cv-foot"><span>SHORTHAND · 04</span><span>5,518 WORDS</span></div></div>
        </div>
        <div class="cf-card" data-name="考研英一" data-alias="考研证道" data-count="5,492 词" data-diff="难度 8" data-c="#272831">
          <div class="cover"><div class="cv-slip"><span class="cv-name">考研英一</span><span class="cv-alias">考研证道</span></div><span class="cv-seal">道</span><div class="cv-foot"><span>SHORTHAND · 05</span><span>5,492 WORDS</span></div></div>
        </div>
      </div>
      <button class="cf-btn prev" id="cf-prev" type="button" aria-label="上一本">‹</button>
      <button class="cf-btn next" id="cf-next" type="button" aria-label="下一本">›</button>
      <div class="cf-meta">
        <div class="cm-main"><b id="cf-name">高考大纲</b><span id="cf-alias">三年苦修</span><em id="cf-count">3,678 词 · 难度 4</em></div>
        <router-link class="cta"  to="/shelf">翻开这本书 <span class="a">→</span></router-link>
      </div>
      <div class="cf-dots" id="cf-dots"></div>
    </div>
  </div>
</section>


<section class="sec booksec" id="book">
  <div class="wrap">
    <div class="book-grid">
      <div class="book-copy">
        <div class="mark rv"><b>04</b>翻开 · Turn the page</div>
        <h2 class="rv d1">翻开，<br>是另一段<em>旅程</em></h2>
        <p class="rv d2">每一本词书都是一条单独的路。选一本，翻开第一组十词；读完这一组，再决定下一组往哪走。</p>
        <ul class="book-points rv d2">
          <li>每组随机 10 词，认识就标熟，永不再见</li>
          <li>先过只跳本轮，下一轮它还会出现</li>
          <li>收藏与熟词，是两条不同的路</li>
          <li>英美双音，点一下就能听</li>
        </ul>
        <div class="fx-chips rv d2" aria-label="本区生效的特效">
          <button class="fx-chip" type="button" data-fx="14"><b>FX 14</b><i>3D 翻书 · 点书页翻开/合上</i></button>
        </div>
      </div>
      <div>
        <div class="book-stage">
          <div class="book" id="book-card" role="button" tabindex="0" aria-label="翻开词书">
            <span class="ribbon"></span>
            <div class="sheet left">
              <div class="bk-tag">当前在读 · CURRENT BOOK</div>
              <div class="bk-title">高考大纲</div>
              <div class="bk-desc">三年苦修 · 高考必备核心词，覆盖考纲全部词汇，按频率与难度编排。</div>
              <div class="bk-rule"></div>
              <div class="bk-prog">
                <div class="bk-ring" style="--p:37%"><span><b>37%</b><small>完成</small></span></div>
                <div style="flex:1">
                  <div class="bk-stat"><span>累计学习</span><b>1,284 / 3,678</b></div>
                  <div class="bk-stat"><span>当前轮次</span><b>第 3 轮</b></div>
                </div>
              </div>
              <div class="bk-foot"><span>神也背单词</span><span>P. 037</span></div>
            </div>
            <div class="sheet base">
              <div class="bk-tag">CHOOSE YOUR PATH</div>
              <div class="r-title">翻开之后</div>
              <div class="r-sub">FIVE WAYS TO GO ON</div>
              <div class="menu">
                <router-link class="mi primary"  to="/shelf">继续背 <span class="arw">→</span></router-link>
                <router-link class="mi"  to="/shelf">查看全部单词 <span class="arw">→</span></router-link>
                <router-link class="mi"  to="/shelf">收藏夹 <span class="arw">→</span></router-link>
                <router-link class="mi"  to="/shelf">熟词本 <span class="arw">→</span></router-link>
                <router-link class="mi"  to="/shelf">换一本书 <span class="arw">→</span></router-link>
              </div>
            </div>
            <div class="leaf" id="leaf">
              <div class="face front">
                <div class="f-top"><span>神也背单词</span><span>NO. 002</span></div>
                <div class="f-mid">
                  <svg viewBox="0 0 30 30" fill="none" aria-hidden="true"><path d="M15 1l2.6 11.4L29 15l-11.4 2.6L15 29l-2.6-11.4L1 15l11.4-2.6L15 1z" fill="currentColor"/></svg>
                  <b>翻开书</b>
                  <span>轻点这一页 · Turn the page</span>
                </div>
                <div class="f-bot">Paper Edition · 纸白卷</div>
              </div>
              <div class="face back">
                <div class="bk-tag">INSIDE THE BOOK</div>
                <div class="b-title">书里有什么</div>
                <div class="b-list">
                  <div><i>✦</i><span>每组随机 10 词，认识就标熟</span></div>
                  <div><i>✦</i><span>先过只跳本轮，下轮仍会出现</span></div>
                  <div><i>✦</i><span>收藏与熟词，是两条不同的路</span></div>
                  <div><i>✦</i><span>英美双音，点一下就能听</span></div>
                </div>
                <div class="b-sign">— 神也背单词 · 词书内页 —</div>
              </div>
            </div>
          </div>
        </div>
        <div class="book-hint">TAP THE PAGE · 点击书页翻开 / 合上</div>
      </div>
    </div>
  </div>
</section>


<section class="tilt-sec" id="tilt-sec">
  <div class="wrap tilt-grid">
    <div class="tilt-copy">
      <div class="mark rv"><b>05</b>词卡 · Specimen</div>
      <h2 class="rv d1">一张会跟手的<br><em>全息词卡</em></h2>
      <p class="rv d2">真实词卡就长这样。它还是一张好玩的卡：鼠标移上去，卡片随视角倾斜，镭射光泽跟着走；点「标熟」盖个章，自动换下一个词。</p>
      <ul class="rv d2">
        <li>三层 translateZ 视差：单词 42px / 释义 34px / 喇叭 34px</li>
        <li>color-dodge 镭射层 + soft-light 高光，随鼠标坐标移动</li>
        <li>触屏按住卡片滑动也能倾斜（幅度收敛）· 减弱动效时只保留点击</li>
      </ul>
      <div class="fx-chips rv d2" aria-label="本区生效的特效">
        <button class="fx-chip" type="button" data-fx="11"><b>FX 11</b><i>3D 倾斜全息卡 · 鼠标移上去</i></button>
        <button class="fx-chip" type="button" data-fx="16"><b>FX 16</b><i>滚动渐显</i></button>
      </div>
    </div>
    <div>
      <div class="tilt-wrap rv d1" id="tilt">
        <div class="specimen-label"><span>SPECIMEN · 词卡样张</span><i id="wc-dots">01 / 03</i></div>
        <div class="wordcard" id="tilt-card">
          <i class="holo" aria-hidden="true"></i><i class="glare" aria-hidden="true"></i>
          <div class="stamp-hit" id="stamp-hit">熟</div>
          <div class="wc-top"><span class="idx" id="wc-idx">HIGH SCHOOL CORE · 001</span>
            <button class="say" id="wc-say" type="button" aria-label="朗读单词"><svg viewBox="0 0 24 24"><path d="M5 10v4h3l4 3V7l-4 3z"/><path d="M16 9a4 4 0 0 1 0 6"/></svg></button>
          </div>
          <div class="wc-word"><span id="wc-word">abandon</span><span class="pos" id="wc-pos">v.</span></div>
          <div class="wc-phon"><span>UK <b id="wc-uk">/əˈbæn.dən/</b></span><span>US <b id="wc-us">/əˈbændən/</b></span></div>
          <div class="wc-mean" id="wc-mean">放弃；抛弃；遗弃</div>
          <div class="wc-marks">
            <button id="mk-know" type="button"><svg viewBox="0 0 24 24"><path d="M20 6 9 17l-5-5"/></svg>标熟</button>
            <button id="mk-skip" type="button"><svg viewBox="0 0 24 24"><path d="M5 12h14"/><path d="m13 6 6 6-6 6"/></svg>先过</button>
            <button id="mk-star" type="button"><svg viewBox="0 0 24 24"><path d="m12 3 2.7 5.8 6.3.8-4.6 4.3 1.2 6.2L12 17l-5.6 3.1 1.2-6.2L3 9.6l6.3-.8z"/></svg><span id="star-txt">收藏</span></button>
          </div>
        </div>
        <div class="wc-hint">移动鼠标倾斜卡片 · 点「标熟」盖个章，换下一个词</div>
      </div>
    </div>
  </div>
</section>


<section class="finale">
  <div class="wrap">
    <div class="finale-card rv">
      <div class="mark"><b>06</b>成神之路 · Ascend</div>
      <h2>开始你的<br><em>成神之路</em></h2>
      <p>不需要准备，不需要承诺。选一本词书，翻开第一组十词。</p>
      <router-link class="cta" data-magnetic  to="/shelf">现在就试试 <span class="a">→</span></router-link>
      <div class="finale-links">
        <router-link  to="/shelf">先看看里面有什么</router-link>
        <a href="#book">回到翻开那一页</a>
      </div>
    </div>
  </div>
</section>
</main>


<footer class="foot">
  <div class="wrap foot-row">
    <div>
      <div class="brand">
        <svg viewBox="0 0 30 30" fill="none" aria-hidden="true" style="width:24px;height:24px;color:var(--red)"><path d="M15 1l2.6 11.4L29 15l-11.4 2.6L15 29l-2.6-11.4L1 15l11.4-2.6L15 1z" fill="currentColor"/></svg>
        <span>神也背单词</span>
      </div>
      <small>神也背单词 · 纸白卷 · 开关组件改编自 Uiverse「Switch by Galahhad」(MIT)</small>
    </div>
    <div class="foot-links">
      <a href="http://godalsoword.top/wiki/" target="_blank" rel="noopener">星河设定集</a>
      <button type="button" id="open-gate">星河后台</button>
      <a href="https://github.com/WxhnQuXihe/Quick-Word-Memorization" target="_blank" rel="noopener">GitHub</a>
    </div>
  </div>
</footer>


<button class="lab-fab" id="lab-fab" type="button"><i></i>讲义 · 16 个技术点</button>
<aside class="lab-panel" id="lab-panel" aria-hidden="true" aria-label="本页技术讲义">
  <div class="lp-head"><b>本页技术讲义</b><button id="lab-close" type="button" aria-label="关闭">×</button></div>
  <ol id="lab-list">
    <li data-target=".hero"><span>01</span><div><b>视差滚动 Parallax</b><i>hero 四层 data-depth · rAF 统一 translate3d</i></div></li>
    <li data-target="#hero-title"><span>02</span><div><b>模糊渐显 Blur Reveal</b><i>标题拆字 · blur(14px)→0，每字延迟 45ms</i></div></li>
    <li data-target="#rn-underline"><span>03</span><div><b>手绘圈注 Rough Notation</b><i>内联 SVG 抖动路径 + stroke-dashoffset 描出</i></div></li>
    <li data-target="#quote"><span>04</span><div><b>逐字点亮 Scroll Text Reveal</b><i>按字在视口的位置算 opacity 0.14→1</i></div></li>
    <li data-target="#vf"><span>05</span><div><b>可变字重 Variable Font</b><i>Noto Serif SC 可变轴 · 字重随鼠标距离插值</i></div></li>
    <li data-target="#dots"><span>06</span><div><b>点阵光场 Interactive Dot Grid</b><i>Canvas 点阵被鼠标推开、染红、缓动复位</i></div></li>
    <li data-target=".hero-meta"><span>07</span><div><b>数字滚动 Count Up</b><i>1.5s easeOutExpo · tabular-nums 防跳动</i></div></li>
    <li data-target="#cta-hero"><span>08</span><div><b>磁吸按钮 Magnetic</b><i>边缘 90px 内按钮与箭头向光标偏移</i></div></li>
    <li data-target="#stack"><span>09</span><div><b>滚动卡片堆叠 Scroll Stack</b><i>sticky + 后卡压上前卡时缩小 6% 变暗 22%</i></div></li>
    <li data-target="#cf"><span>10</span><div><b>3D 封面流 Coverflow</b><i>rotateY ±46° · 拖动 / 方向键 / 2.8s 自动播放</i></div></li>
    <li data-target="#tilt"><span>11</span><div><b>三维倾斜全息卡 3D Tilt</b><i>rotateX/Y 16° · translateZ 分层 · 镭射跟随</i></div></li>
    <li data-target="#top"><span>12</span><div><b>阅读进度条 Scroll Progress</b><i>顶部 3px 渐变条 · 只改 scaleX</i></div></li>
    <li data-target="#theme-btn"><span>13</span><div><b>模式切换 · 纸白 ⇄ 整活</b><i>开关触发 · clip-path: circle() 从开关扩散换页</i></div></li>
    <li data-target="#book"><span>14</span><div><b>3D 书页翻开 Card Flip</b><i>preserve-3d + rotateY(-180deg) + backface</i></div></li>
    <li data-target=".ticker"><span>15</span><div><b>无限跑马灯 Marquee</b><i>内容复制两份 · translateX(-50%) · 悬停暂停</i></div></li>
    <li data-target="#essentials"><span>16</span><div><b>滚动渐显 Scroll Reveal</b><i>IntersectionObserver + 错峰延迟</i></div></li>
  </ol>
  <div class="lp-tools">
    <button type="button" class="tour-start" id="tour-start">▶ 自动导览 · 逐个看 16 个</button>
    <button type="button" id="fx-toggle" title="在页面上标出每个效果的位置">FX 角标</button>
  </div>
  <div class="lp-foot">点任意一条会跳到对应位置并高亮。每项的完整拆解和可抄代码在同目录 <b>EFFECTS.md</b>。</div>
</aside>


<div class="tour-bar" id="tour-bar" role="status" aria-live="polite">
  <div class="tour-no"><b id="tour-no">01</b><span id="tour-of">/ 16</span></div>
  <div class="tour-txt"><b id="tour-title"></b><span id="tour-tip"></span></div>
  <div class="tour-acts">
    <button type="button" id="tour-prev" aria-label="上一项">←</button>
    <button type="button" class="tour-next" id="tour-next">下一步 →</button>
    <button type="button" id="tour-exit">退出</button>
  </div>
  <div class="tour-pg"><i id="tour-pg"></i></div>
</div>


<div class="rm-bar" id="rm-bar" role="status">
  <span><b>检测到系统开启了「减少动态效果」</b>，浏览器把本页动效降级了——这就是你只看到很少效果的原因。</span>
  <button type="button" id="rm-force">强制开启动效</button>
</div>


<div class="gate" id="gate" role="dialog" aria-modal="true" aria-label="星河后台通行码">
  <form class="gate-card" id="gate-form" novalidate>
    <span class="gseal" aria-hidden="true">星</span>
    <div class="gk">星河后台 / GATE</div>
    <h3>请输入通行码</h3>
    <p class="gh">这里只给值守的人。</p>
    <input id="gate-input" type="password" inputmode="text" autocomplete="off" placeholder="通行码" />
    <div class="gate-err" id="gate-err"></div>
    <div class="gate-acts">
      <button type="button" class="gate-cancel" id="gate-cancel">取消</button>
      <button type="submit" class="gate-enter">进入后台 ↗</button>
    </div>
  </form>
</div>
<div class="toast" id="toast"></div>

  </div>
</template>
