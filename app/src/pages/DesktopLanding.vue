<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { showToast } from 'vant'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { resolveAssetUrl } from '../api/http'

gsap.registerPlugin(ScrollTrigger)

const router = useRouter()
const root = ref<HTMLElement | null>(null)
const flip = ref<HTMLElement | null>(null)
const book = ref<HTMLElement | null>(null)
const showAdminGate = ref(false)
const adminPass = ref('')
const videoSrc = resolveAssetUrl('/media/night-1080.mp4')
const posterSrc = resolveAssetUrl('/media/night-poster.jpg')

let opened = false
let animating = false
let gsapContext: ReturnType<typeof gsap.context> | null = null
const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

function goShelf() {
  router.push('/shelf')
}

function toggleBook() {
  if (animating || !flip.value || !book.value) return
  animating = true
  opened = !opened
  const reduce = reduceMotion()
  gsap.to(flip.value, {
    rotationY: opened ? -180 : 0,
    duration: reduce ? 0 : 1,
    ease: 'power3.inOut',
    onComplete: () => { animating = false }
  })
  gsap.to(book.value, { y: opened ? -10 : 0, duration: reduce ? 0 : .6, ease: 'power2.out' })
  book.value.classList.toggle('open', opened)
}

function askAdmin() {
  adminPass.value = ''
  showAdminGate.value = true
}

function confirmAdmin() {
  if (adminPass.value.trim() !== 'bgnk') {
    showToast('通行码不对')
    return
  }
  showAdminGate.value = false
  window.open('http://godalsoword.top/admin/login', '_blank', 'noopener')
}

function closeAdmin() {
  showAdminGate.value = false
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') closeAdmin()
}

onMounted(() => {
  window.addEventListener('keydown', onKeydown)
  nextTick(() => {
    if (!root.value) return
    const reduce = reduceMotion()
    gsapContext = gsap.context(() => {
      const nav = root.value?.querySelector('.nav')
      if (nav) {
        ScrollTrigger.create({
          start: 60,
          onUpdate: (self) => nav.classList.toggle('solid', self.scroll() > 60)
        })
      }
      if (reduce) return
      const tl = gsap.timeline({
        scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: 1 }
      })
      tl.to('.hero-media', { yPercent: 14, scale: 1.06, ease: 'none' }, 0)
        .to('.hero-inner', { yPercent: -24, opacity: 0, ease: 'none' }, 0)
      gsap.from('.hero-kicker', { y: 24, opacity: 0, duration: 1, ease: 'power3.out', delay: .15 })
      gsap.from('.hero-title', { y: 50, opacity: 0, duration: 1.2, ease: 'power3.out', delay: .28 })
      gsap.from('.hero-sub', { y: 24, opacity: 0, duration: 1, ease: 'power3.out', delay: .5 })
      gsap.from('.hero-actions', { y: 20, opacity: 0, duration: 1, ease: 'power3.out', delay: .64 })
      gsap.from('.hero-meta div', { y: 16, opacity: 0, duration: .9, ease: 'power3.out', stagger: .1, delay: .8 })
      ScrollTrigger.batch('.feat-row', {
        start: 'top 88%',
        onEnter: (batch) => gsap.from(batch, { y: 24, opacity: 0, duration: .7, stagger: .08, ease: 'power3.out' })
      })
      gsap.utils.toArray<HTMLElement>('.reveal').forEach((el) => {
        gsap.from(el, { y: 40, opacity: 0, duration: .9, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 85%' } })
      })
      gsap.utils.toArray<HTMLElement>('.manifesto .eyebrow, .manifesto p, .manifesto .foot').forEach((el, i) => {
        gsap.from(el, { y: 36, opacity: 0, duration: 1, ease: 'power3.out', delay: i * .08, scrollTrigger: { trigger: el, start: 'top 88%' } })
      })
    }, root.value)
  })
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown)
  gsapContext?.revert()
})
</script>

<template>
  <div ref="root" class="landing">
    <nav class="nav" id="nav">
      <a class="nav-brand" href="#top">
        <svg class="m" viewBox="0 0 30 30" fill="none" aria-hidden="true">
          <path d="M15 1l2.6 11.4L29 15l-11.4 2.6L15 29l-2.6-11.4L1 15l11.4-2.6L15 1z" fill="currentColor" />
        </svg>
        <span>神也背单词</span>
      </a>
      <div class="nav-links">
        <a href="#meaning">关于</a>
        <a href="#features">特征</a>
        <a href="#book">翻开</a>
      </div>
      <div class="nav-right">
        <a class="btn-line" href="https://github.com/WxhnQuXihe/Quick-Word-Memorization" target="_blank" rel="noopener">GitHub</a>
      </div>
    </nav>

    <header class="hero" id="top">
      <div class="hero-media">
        <video :src="videoSrc" :poster="posterSrc" autoplay muted loop playsinline preload="auto" aria-label="神也背单词深空影像"></video>
      </div>
      <div class="hero-veil"></div>
      <div class="wrap hero-inner">
        <div class="hero-kicker">Memorize · Ascend · Transcend</div>
        <h1 class="hero-title">神也<span class="row2" data-text="背单词">背单词</span></h1>
        <p class="hero-sub">给中文备考者的极简背词工具。没有注册、没有每日目标，只有词书与十词一组，翻开就背。</p>
        <div class="hero-actions">
          <button class="cta-main" type="button" @click="goShelf">现在就试试 <span class="a">→</span></button>
          <a class="cta-text" href="#meaning">了解它是什么 <span>↓</span></a>
        </div>
      </div>
      <div class="hero-meta">
        <div>词书<b>5 本在架</b></div>
        <div>字库<b>6,766 词条</b></div>
        <div>分组<b>十词一组</b></div>
      </div>
      <div class="scroll-cue"><span>SCROLL</span><i></i></div>
    </header>

    <section class="manifesto" id="meaning">
      <div class="wrap">
        <div class="eyebrow">Why god also memorizes</div>
        <p>背单词不该是<br>一件苦差事。<em>翻开书，现在就开始，</em>让每一个词，走成通往神明的台阶。</p>
        <div class="foot">
          <div><h4>极简，是一种尊重</h4><span>没有冗余目标与打卡焦虑，把注意力还给词本身。</span></div>
          <div><h4>十词一组，恰到好处</h4><span>按词书随机抽取，一组即一段旅程，不压垮也不敷衍。</span></div>
          <div><h4>读得进去，才记得住</h4><span>纸白温润、夜航沉静，排版为长时间阅读而设计。</span></div>
        </div>
      </div>
    </section>

    <section class="features" id="features">
      <div class="wrap">
        <div class="feat-intro reveal">
          <h2>三件小事，<br>让背词轻盈起来</h2>
          <div class="n">01 — 03 / ESSENTIALS</div>
        </div>
        <div class="feat-row">
          <div class="feat-no">01</div>
          <div class="feat-h"><small>Ten words a set</small>十词一组 · 随机抽取</div>
          <div class="feat-d">按当前词书随机抽 10 个词为一组，<b>不按遗忘曲线、不设每日目标</b>。最后一组可能不足十词，照样翻开就背。</div>
        </div>
        <div class="feat-row">
          <div class="feat-no">02</div>
          <div class="feat-h"><small>Three markings</small>标熟 · 先过 · 收藏</div>
          <div class="feat-d">认识了就<b>标熟</b>永不再见；临时跳过用<b>先过</b>，只跳本轮；喜欢的收进<b>私人词书</b>。三种状态，各得其所。</div>
        </div>
        <div class="feat-row">
          <div class="feat-no">03</div>
          <div class="feat-h"><small>Dual phonetics</small>英美双音 · 在线朗读</div>
          <div class="feat-d">英美音标同时呈现，点击喇叭即可朗读。<b>音频由服务端提供，需要联网加载。</b></div>
        </div>
      </div>
    </section>

    <section class="book-sec" id="book">
      <div class="book-head">
        <div class="eyebrow">Turn the page</div>
        <h2>翻开，是另一段旅程</h2>
      </div>
      <div class="stage">
        <div ref="book" class="book" @click="toggleBook">
          <div class="bshadow"></div>
          <div class="page page-left paper-side">
            <div class="pi">
              <div class="p-tag">当前在读</div>
              <div class="p-title">高中核心词</div>
              <div class="p-desc">高考必备核心 3500 词，覆盖考纲全部词汇，按频率与难度精心编排。</div>
              <div class="p-rule"></div>
                <div class="p-progress">
                  <div class="p-ring" style="--p:37%">
                    <span><b>37%</b><small>完成</small></span>
                  </div>
                  <div class="p-progress-copy">
                    <div class="p-stat"><span>累计学习</span><b>1,284 / 3,500</b></div>
                    <div class="p-stat"><span>当前轮次</span><b>第 3 轮</b></div>
                  </div>
                </div>
            </div>
          </div>
          <div ref="flip" class="flip">
            <div class="front">
              <div class="r-title">翻开之后</div>
              <div class="r-sub">CHOOSE YOUR PATH</div>
              <button class="mi primary" type="button" @click.stop="goShelf">继续背 <span class="arw">→</span></button>
              <button class="mi" type="button" @click.stop="goShelf">查看全部单词</button>
              <button class="mi" type="button" @click.stop="goShelf">收藏夹</button>
              <button class="mi" type="button" @click.stop="goShelf">熟词本</button>
              <button class="mi" type="button" @click.stop="goShelf">换一本书</button>
            </div>
            <div class="back">
              <div class="r-title">Inside the book</div>
              <div class="back-note">
                · 每组随机 10 词，认识就标熟<br>
                · 先过只跳本轮，下轮仍会出现<br>
                · 收藏与熟词，是两条不同的路<br>
                · 英美双音，点一下就能听
              </div>
              <div class="back-sign">— 神也背单词 · 词书内页 —</div>
            </div>
          </div>
          <div class="page page-right paper-side"></div>
        </div>
      </div>
    </section>

    <section class="finale">
      <div class="wrap">
        <h2>开始你的<br><em>成神之路</em></h2>
        <p>不需要注册，不需要承诺。选一本词书，翻开第一组十词。</p>
        <button class="cta-main" type="button" @click="goShelf">现在就试试 <span class="a">→</span></button>
      </div>
    </section>

    <div class="wrap foot">
      <div class="b">神也背单词</div>
      <div class="foot-links">
        <a href="http://godalsoword.top/wiki/" target="_blank" rel="noopener">星河设定集</a>
        <button type="button" @click="askAdmin">星河后台</button>
      </div>
    </div>

    <div v-if="showAdminGate" class="gate-mask" @click.self="closeAdmin">
      <form class="gate-card" @submit.prevent="confirmAdmin">
        <p class="gate-kicker">星河后台 / GATE</p>
        <h3>请输入通行码</h3>
        <p class="gate-help">这里只给值守的人。</p>
        <input v-model="adminPass" type="password" inputmode="text" autocomplete="current-password" placeholder="通行码" autofocus />
        <div class="gate-actions">
          <button type="button" class="gate-cancel" @click="closeAdmin">取消</button>
          <button type="submit" class="gate-enter">进入后台 ↗</button>
        </div>
      </form>
    </div>
  </div>
</template>

<style scoped>
.landing {
  --paper: #07090e;
  --surface: #10131b;
  --surface-2: #171b25;
  --ink: #f4f6fb;
  --muted: #aab4cc;
  --line: rgba(255,255,255,.10);
  --line-strong: rgba(255,255,255,.20);
  --accent: #8fb4ff;
  --accent-2: #c9b8ff;
  min-height: 100vh;
  background: var(--paper);
  color: var(--ink);
  font-family: var(--font-sans);
  line-height: 1.6;
}
.landing * { box-sizing: border-box; }
.landing a { color: inherit; text-decoration: none; }
.landing button { font: inherit; }
.wrap { max-width: 1320px; margin: 0 auto; padding: 0 clamp(24px, 5vw, 72px); }
.nav { position: fixed; top: 0; left: 0; right: 0; z-index: 80; height: 88px; display: flex; align-items: center; padding: 0 clamp(24px, 5vw, 72px); transition: height .4s var(--ease), background .5s var(--ease), border-color .5s; }
.nav.solid { height: 72px; background: rgba(7,9,14,.72); backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px); border-bottom: 1px solid var(--line); }
.nav-brand { display: flex; align-items: center; gap: 11px; font-weight: 700; font-size: 17px; letter-spacing: .02em; }
.nav-brand .m { width: 24px; height: 24px; color: #9FBBFF; filter: drop-shadow(0 0 8px rgba(143,180,255,.5)); }
.nav-links { display: flex; gap: 34px; margin-left: 56px; }
.nav-links a { font-size: 13.5px; color: var(--muted); transition: color .25s; letter-spacing: .02em; }
.nav-links a:hover { color: var(--ink); }
.nav-right { margin-left: auto; display: flex; align-items: center; gap: 20px; }
.btn-line { font-size: 13px; color: var(--muted); transition: color .25s; cursor: pointer; }
.btn-line:hover { color: var(--ink); }
.btn-pill { padding: 10px 20px; border: 1px solid var(--line-strong); border-radius: 100px; font-size: 13px; cursor: pointer; transition: all .3s var(--ease); background: rgba(255,255,255,.03); color: var(--ink); }
.btn-pill:hover { background: rgba(255,255,255,.10); border-color: rgba(255,255,255,.4); }
.hero { position: relative; height: 100svh; min-height: 620px; overflow: hidden; display: flex; align-items: flex-end; }
.hero-media { position: absolute; inset: -8% 0; height: 116%; will-change: transform; }
.hero-media video { width: 100%; height: 100%; object-fit: cover; filter: grayscale(.10) contrast(1.04) brightness(.86); }
.hero-veil { position: absolute; inset: 0; pointer-events: none; background: linear-gradient(180deg, rgba(7,9,14,.74) 0%, rgba(7,9,14,.12) 32%, rgba(7,9,14,.30) 60%, rgba(7,9,14,.95) 100%), radial-gradient(ellipse 62% 58% at 20% 44%, rgba(7,9,14,.66), transparent 74%); }
.hero-inner { position: relative; z-index: 5; width: 100%; padding-bottom: clamp(96px, 11vh, 128px); will-change: transform, opacity; }
.hero-kicker { display: inline-flex; align-items: center; gap: 12px; font-family: var(--font-mono); font-size: 12px; letter-spacing: .34em; color: var(--muted); text-transform: uppercase; margin-bottom: clamp(20px, 3vh, 34px); }
.hero-kicker::before { content: ""; width: 38px; height: 1px; background: var(--accent); opacity: .8; }
.hero-title { font-family: var(--font-serif); font-weight: 900; letter-spacing: -.01em; line-height: 1.02; font-size: clamp(58px, 10.5vw, 158px); text-shadow: 0 4px 60px rgba(0,0,0,.55); }
.hero-title .row2 {
  position: relative;
  display: block;
  isolation: isolate;
  color: #f4f6fb;
  -webkit-text-fill-color: #f4f6fb;
}
.hero-title .row2::before {
  content: attr(data-text);
  position: absolute;
  inset: 0;
  z-index: -1;
  pointer-events: none;
  white-space: nowrap;
  color: transparent;
  background: linear-gradient(100deg, #ff9274 0%, #ffd679 25%, #9fe3c1 50%, #82c7ff 75%, #c0a9ff 100%);
  background-size: 180% 100%;
  background-position: 50% 50%;
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
  filter: blur(24px);
  opacity: .18;
  transform: translateZ(0);
  text-shadow: none;
  animation: hero-glow 8s ease-in-out infinite;
}
.hero-title .row2::after {
  content: attr(data-text);
  position: absolute;
  inset: 0;
  z-index: 1;
  pointer-events: none;
  white-space: nowrap;
  color: transparent;
  background: linear-gradient(100deg, #ff9274 0%, #ffd679 25%, #9fe3c1 50%, #82c7ff 75%, #c0a9ff 100%);
  background-size: 180% 100%;
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
  text-shadow: none;
  animation: hero-rainbow 16s ease-in-out infinite alternate;
}
@keyframes hero-rainbow {
  from { background-position: 0% 50%; }
  to { background-position: 100% 50%; }
}
@keyframes hero-glow {
  0%, 100% { opacity: .18; }
  50% { opacity: .38; }
}
@supports not ((-webkit-background-clip: text) or (background-clip: text)) {
  .hero-title .row2::before,
  .hero-title .row2::after { display: none; }
}
@media (prefers-reduced-motion: reduce) {
  .hero-title .row2::before { animation: none; opacity: .22; }
  .hero-title .row2::after { animation: none; background-position: 50% 50%; }
}
.hero-sub { margin-top: clamp(22px, 3.4vh, 34px); max-width: 520px; color: var(--muted); font-size: clamp(14px, 1.5vw, 18px); font-weight: 300; line-height: 1.85; }
.hero-actions { margin-top: clamp(28px, 4vh, 42px); display: flex; align-items: center; gap: 18px; flex-wrap: wrap; }
.cta-main { display: inline-flex; align-items: center; gap: 12px; padding: 16px 34px; border-radius: 100px; border: 0; background: var(--ink); color: #0b0d12; font-weight: 700; font-size: 15px; letter-spacing: .01em; transition: transform .35s var(--ease), box-shadow .35s var(--ease); cursor: pointer; }
.cta-main:hover { transform: translateY(-2px); box-shadow: 0 16px 40px rgba(180,200,255,.25); }
.cta-main .a { transition: transform .3s var(--ease); }
.cta-main:hover .a { transform: translateX(4px); }
.cta-text { font-size: 14px; color: var(--muted); display: inline-flex; align-items: center; gap: 8px; transition: color .25s; }
.cta-text:hover { color: var(--ink); }
.hero-meta { position: absolute; left: clamp(24px, 5vw, 72px); bottom: 28px; display: flex; gap: 32px; z-index: 6; padding-top: 14px; text-shadow: 0 2px 12px rgba(0,0,0,.8); }
.hero-meta div { font-family: var(--font-mono); font-size: 11px; letter-spacing: .16em; color: #6d7897; text-transform: uppercase; }
.hero-meta b { display: block; font-family: var(--font-sans); font-size: 16px; letter-spacing: 0; color: var(--ink); font-weight: 600; margin-top: 4px; }
.scroll-cue { position: absolute; right: clamp(24px, 5vw, 72px); bottom: 30px; z-index: 6; display: flex; flex-direction: column; align-items: center; gap: 10px; }
.scroll-cue span { font-family: var(--font-mono); font-size: 10px; letter-spacing: .26em; color: #6d7897; writing-mode: vertical-rl; }
.scroll-cue i { width: 1px; height: 46px; background: linear-gradient(var(--accent), transparent); animation: cue 2s var(--ease) infinite; }
@keyframes cue { 0% { transform: scaleY(0); transform-origin: top; } 45% { transform: scaleY(1); transform-origin: top; } 55% { transform: scaleY(1); transform-origin: bottom; } 100% { transform: scaleY(0); transform-origin: bottom; } }
.manifesto { padding: clamp(140px,22vh,260px) 0 clamp(120px,18vh,200px); background: #07090e; }
.manifesto .eyebrow, .book-head .eyebrow { font-family: var(--font-mono); font-size: 12px; letter-spacing: .32em; color: var(--accent); text-transform: uppercase; margin-bottom: clamp(28px,5vh,48px); }
.manifesto p { font-size: clamp(26px,4.2vw,58px); font-weight: 300; line-height: 1.42; letter-spacing: -.005em; max-width: 18em; color: #e8ecf6; }
.manifesto p em { font-style: normal; color: var(--accent-2); font-weight: 500; white-space: nowrap; }
.manifesto .foot { margin-top: clamp(48px,7vh,80px); display: flex; gap: 60px; flex-wrap: wrap; border-top: 1px solid var(--line); padding-top: 36px; }
.manifesto .foot div { max-width: 280px; }
.manifesto .foot h4 { font-size: 14px; font-weight: 600; margin-bottom: 10px; color: var(--ink); }
.manifesto .foot span { font-size: 13.5px; color: #6d7897; font-weight: 300; line-height: 1.8; }
.features { background: #07090e; padding-bottom: clamp(120px,18vh,200px); }
.feat-intro { display: flex; justify-content: space-between; align-items: flex-end; gap: 40px; border-top: 1px solid var(--line); padding-top: clamp(40px,6vh,64px); margin-bottom: clamp(64px,9vh,110px); }
.feat-intro h2 { font-size: clamp(34px,5vw,72px); font-weight: 700; letter-spacing: -.015em; line-height: 1.12; max-width: 12em; }
.feat-intro .n { font-family: var(--font-mono); color: #6d7897; font-size: 11px; letter-spacing: .1em; padding-bottom: 12px; white-space: nowrap; }
.feat-row { display: grid; grid-template-columns: 64px 1fr 1.15fr; gap: clamp(20px,3vw,48px); padding: clamp(44px,6vh,72px) 0; border-top: 1px solid var(--line); align-items: start; }
.feat-row:last-child { border-bottom: 1px solid var(--line); }
.feat-no { font-family: var(--font-mono); font-size: 14px; color: #6d7897; padding-top: 6px; letter-spacing: .1em; }
.feat-h { font-size: clamp(24px,3.2vw,40px); font-weight: 600; letter-spacing: -.01em; line-height: 1.24; }
.feat-h small { display: block; font-size: 11px; font-weight: 400; color: #6d7897; letter-spacing: .14em; font-family: var(--font-mono); text-transform: uppercase; margin-bottom: 14px; }
.feat-d { font-size: clamp(14px,1.45vw,16px); color: var(--muted); font-weight: 300; line-height: 1.95; max-width: 36em; }
.feat-d b { color: var(--ink); font-weight: 600; }
.book-sec { position: relative; background: #07090e; padding: clamp(100px,14vh,150px) 0 clamp(64px,9vh,110px); border-top: 1px solid var(--line); }
.book-head { text-align: center; margin-bottom: clamp(52px,8vh,90px); }
.book-head .eyebrow { margin-bottom: 0; }
.book-head h2 { font-size: clamp(32px,4.6vw,62px); font-weight: 700; letter-spacing: -.015em; margin-top: 22px; }
.stage { perspective: 2000px; display: flex; justify-content: center; min-height: 360px; }
.book { position: relative; width: min(800px,92vw); height: 360px; transform-style: preserve-3d; cursor: pointer; }
.bshadow { position: absolute; left: 6%; right: 6%; bottom: -34px; height: 46px; background: rgba(0,0,0,.7); filter: blur(30px); border-radius: 50%; }
.page { position: absolute; top: 0; width: 50%; height: 100%; min-height: 0; backface-visibility: hidden; }
.paper-side { background: linear-gradient(158deg,#faf6ec,#efe8d6); color: #1c2622; border-radius: 12px 0 0 12px; box-shadow: inset -20px 0 34px rgba(90,70,30,.13); }
.page-left { left: 0; }
.page-right { right: 0; border-radius: 0 12px 12px 0; box-shadow: inset 20px 0 34px rgba(90,70,30,.13); }
.flip { position: absolute; left: 50%; top: 0; width: 50%; height: 100%; transform-origin: left center; transform-style: preserve-3d; z-index: 5; border-radius: 0 12px 12px 0; background: linear-gradient(158deg,#faf6ec,#efe8d6); color: #1c2622; box-shadow: inset 20px 0 34px rgba(90,70,30,.13); }
.flip .front, .flip .back { position: absolute; inset: 0; padding: clamp(24px,3vw,36px); backface-visibility: hidden; border-radius: 0 12px 12px 0; }
.flip .back { transform: rotateY(180deg); border-radius: 12px 0 0 12px; }
.pi { height: 100%; display: flex; flex-direction: column; }
.p-tag { align-self: flex-start; padding: 5px 12px; border-radius: 20px; background: #dcece5; color: #20685a; font-size: 11px; font-weight: 600; }
.p-title { font-family: var(--font-serif); font-size: clamp(26px,3vw,34px); font-weight: 900; margin: 16px 0 12px; }
.p-desc { font-size: 13px; color: #6b6456; line-height: 1.9; max-width: 290px; }
.p-rule { width: 44px; height: 2px; background: #b8862f; margin: 20px 0; }
.p-stat { font-size: 12px; color: #6b6456; display: flex; justify-content: space-between; max-width: 230px; margin-bottom: 10px; }
.p-stat b { color: #1c2622; font-family: var(--font-mono); font-weight: 600; }
.p-progress { display: flex; align-items: center; gap: 18px; margin-top: 4px; }
.p-ring {
  --p: 0%;
  position: relative; flex: none; width: 94px; height: 94px; border-radius: 50%;
  display: grid; place-items: center;
  background: conic-gradient(#20685a var(--p), #ded7c6 0);
  box-shadow: 0 8px 20px rgba(70, 50, 25, .10);
}
.p-ring::before { content: ""; position: absolute; inset: 7px; border-radius: 50%; background: #fbf6ec; border: 1px solid #e5ddce; }
.p-ring span { position: relative; z-index: 1; display: flex; flex-direction: column; align-items: center; }
.p-ring b { color: #20685a; font-family: var(--font-mono); font-size: 20px; line-height: 1; font-weight: 700; }
.p-ring small { margin-top: 5px; color: #8a8172; font-family: var(--font-sans); font-size: 9px; letter-spacing: .12em; }
.p-progress-copy { flex: 1; min-width: 0; }
.r-title { font-family: var(--font-serif); font-size: 20px; font-weight: 700; }
.r-sub { font-size: 11px; color: #8a8172; margin: 5px 0 12px; font-family: var(--font-mono); letter-spacing: .06em; }
.mi { display: flex; align-items: center; gap: 12px; width: 100%; padding: 8px 12px; border-radius: 11px; margin-bottom: 6px; font-size: 13px; font-weight: 600; color: #2c3833; background: #fff; border: 1px solid #e4dfd2; transition: all .3s var(--ease); cursor: pointer; text-align: left; }
.mi:hover { transform: translateX(4px); border-color: #b8862f; }
.mi.primary { background: linear-gradient(100deg,#20685a,#3f8a6c); color: #fff; border: none; }
.mi .arw { margin-left: auto; opacity: .7; }
.back-note { font-size: 13.5px; line-height: 2.2; color: #3a443d; }
.back-sign { margin-top: 28px; font-size: 11px; color: #8a8172; font-family: var(--font-mono); letter-spacing: .08em; }
.finale { position: relative; padding: clamp(140px,22vh,240px) 0 clamp(120px,16vh,180px); text-align: center; background: radial-gradient(ellipse 70% 60% at 50% 100%, rgba(80,100,180,.16), transparent 68%); }
.finale h2 { font-family: var(--font-serif); font-weight: 900; font-size: clamp(40px,7.5vw,110px); line-height: 1.06; letter-spacing: -.01em; }
.finale h2 em { font-style: normal; color: transparent; background: linear-gradient(100deg,#cfe0ff,#fff 50%,#d9ccff); -webkit-background-clip: text; background-clip: text; }
.finale p { margin: 24px auto 0; color: var(--muted); font-weight: 300; font-size: 16px; max-width: 440px; }
.finale .cta-main { margin-top: 40px; }
.foot { border-top: 1px solid var(--line); padding: 44px 0; display: flex; justify-content: space-between; align-items: center; gap: 24px; flex-wrap: wrap; }
.foot .b { display: flex; align-items: center; gap: 10px; font-weight: 700; font-size: 15px; }
.foot-links { display: flex; align-items: center; gap: 22px; }
.foot-links a, .foot-links button { border: 0; background: transparent; color: #6d7897; font-size: 12px; cursor: pointer; transition: color .2s; padding: 0; }
.foot-links a:hover, .foot-links button:hover { color: var(--ink); }
.foot small { color: #6d7897; font-size: 12px; font-weight: 300; letter-spacing: .02em; }
.gate-mask { position: fixed; inset: 0; z-index: 100; display: grid; place-items: center; padding: 24px; background: rgba(7,9,14,.72); backdrop-filter: blur(12px); }
.gate-card { width: min(380px,100%); padding: 32px; border: 1px solid rgba(255,255,255,.16); border-radius: 14px; background: #10131b; color: var(--ink); box-shadow: 0 30px 90px rgba(0,0,0,.6); }
.gate-kicker { margin: 0 0 12px; color: var(--accent); font-family: var(--font-mono); font-size: 10px; letter-spacing: .18em; }
.gate-card h3 { margin: 0 0 8px; font-size: 22px; }
.gate-help { margin: 0 0 24px; color: var(--muted); font-size: 13px; font-weight: 300; }
.gate-card input { width: 100%; height: 44px; padding: 0 13px; border: 1px solid var(--line-strong); border-radius: 7px; outline: 0; background: rgba(255,255,255,.05); color: var(--ink); font-size: 15px; }
.gate-card input:focus { border-color: var(--accent); }
.gate-actions { display: flex; gap: 8px; margin-top: 16px; }
.gate-actions button { flex: 1; min-height: 42px; border-radius: 7px; cursor: pointer; font-size: 13px; }
.gate-cancel { border: 1px solid var(--line-strong); background: transparent; color: var(--muted); }
.gate-enter { border: 0; background: var(--ink); color: #0b0d12; font-weight: 700; }
@media(max-width:900px) {
  .nav-links { display: none; }
  .hero-meta div:nth-child(3) { display: none; }
  .manifesto .foot { gap: 32px; }
  .feat-intro { flex-direction: column; align-items: flex-start; gap: 18px; }
  .feat-row { grid-template-columns: 40px 1fr; gap: 14px; }
  .feat-row .feat-d { grid-column: 1 / -1; padding-top: 8px; }
  .book { height: 340px; }
  .scroll-cue { display: none; }
}
@media(max-width:560px) {
  .nav { height: 68px; }
  .nav-brand { font-size: 15px; }
  .nav-right { gap: 10px; }
  .btn-line { display: none; }
  .btn-pill { padding: 8px 14px; font-size: 12px; }
  .hero-meta { left: 18px; bottom: 18px; gap: 18px; }
  .hero-meta div { font-size: 9px; }
  .hero-meta b { font-size: 13px; }
  .book { height: 320px; }
  .book .p-title { font-size: 24px; }
  .book .r-title { font-size: 17px; }
  .book .mi { padding: 8px 10px; font-size: 12px; }
  .book-head h2 { font-size: 30px; }
  .finale h2 { font-size: 44px; }
  .foot { padding: 28px 0; }
}
@media(prefers-reduced-motion:reduce) {
  .scroll-cue i { animation: none; }
}
</style>
