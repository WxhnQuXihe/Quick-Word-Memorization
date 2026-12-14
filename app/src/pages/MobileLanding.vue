<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { showToast } from 'vant'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { resolveAssetUrl } from '../api/http'
import { APP_VERSION } from '../version'

gsap.registerPlugin(ScrollTrigger)

const router = useRouter()
const root = ref<HTMLElement | null>(null)
const bookOpen = ref(false)
const showAdminGate = ref(false)
const adminPass = ref('')
const videoSrc = resolveAssetUrl('/media/night-720.mp4')
const posterSrc = resolveAssetUrl('/media/night-poster.jpg')

let gsapContext: ReturnType<typeof gsap.context> | null = null
const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

function goShelf() {
  router.push('/shelf')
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
    if (!root.value || reduceMotion()) return
    gsapContext = gsap.context(() => {
      gsap.from('.m-hero-copy > *', {
        y: 22,
        opacity: 0,
        duration: .8,
        stagger: .08,
        ease: 'power3.out',
        delay: .15
      })
      gsap.utils.toArray<HTMLElement>('.m-reveal').forEach((el) => {
        gsap.from(el, {
          y: 24,
          opacity: 0,
          duration: .7,
          ease: 'power3.out',
          scrollTrigger: { trigger: el, start: 'top 88%' }
        })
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
  <div ref="root" class="mobile-landing">
    <nav class="m-nav">
      <a class="m-brand" href="#top">
        <svg viewBox="0 0 30 30" fill="none" aria-hidden="true">
          <path d="M15 1l2.6 11.4L29 15l-11.4 2.6L15 29l-2.6-11.4L1 15l11.4-2.6L15 1z" fill="currentColor" />
        </svg>
        <span>神也背单词</span>
      </a>
      <a class="m-github" href="https://github.com/WxhnQuXihe/Quick-Word-Memorization" target="_blank" rel="noopener" aria-label="GitHub">
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M12 .7a11.5 11.5 0 0 0-3.64 22.4c.58.11.79-.25.79-.56v-2.2c-3.22.7-3.9-1.37-3.9-1.37-.53-1.34-1.29-1.7-1.29-1.7-1.05-.72.08-.7.08-.7 1.16.08 1.78 1.2 1.78 1.2 1.04 1.77 2.72 1.26 3.38.96.1-.75.4-1.26.73-1.55-2.57-.3-5.27-1.29-5.27-5.75 0-1.27.45-2.31 1.2-3.12-.12-.3-.52-1.48.11-3.08 0 0 .98-.31 3.2 1.19a11.1 11.1 0 0 1 5.82 0c2.22-1.5 3.2-1.19 3.2-1.19.63 1.6.23 2.78.11 3.08.75.81 1.2 1.85 1.2 3.12 0 4.47-2.7 5.44-5.28 5.74.42.36.79 1.07.79 2.16v3.2c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .7Z" />
        </svg>
        <span>GitHub</span>
      </a>
    </nav>

    <header class="m-hero" id="top">
      <div class="m-video-frame">
        <video :src="videoSrc" :poster="posterSrc" autoplay muted loop playsinline preload="metadata" aria-label="神也背单词深空影像"></video>
      </div>
      <div class="m-hero-copy">
        <div class="m-kicker">Memorize · Ascend · Transcend</div>
        <h1>神也<br><span data-text="背单词">背单词</span></h1>
        <p>给中文备考者的极简背词工具。没有注册、没有每日目标，只有词书与十词一组，翻开就背。</p>
        <div class="m-actions">
          <button class="m-cta" type="button" @click="goShelf">现在就试试 <span>→</span></button>
          <a class="m-link" href="#meaning">了解它是什么 ↓</a>
        </div>
        <div class="m-meta">
          <div><small>词书</small><b>5 本在架</b></div>
          <div><small>字库</small><b>6,766 词条</b></div>
          <div><small>分组</small><b>十词一组</b></div>
        </div>
      </div>
    </header>

    <main>
      <section class="m-manifesto m-reveal" id="meaning">
        <div class="m-eyebrow">Why god also memorizes</div>
        <p>背单词不该是<br>一件苦差事。<em>翻开书，现在就开始，</em>让每一个词，走成通往神明的台阶。</p>
        <div class="m-values">
          <div><b>极简，是一种尊重</b><span>没有冗余目标与打卡焦虑，把注意力还给词本身。</span></div>
          <div><b>十词一组，恰到好处</b><span>按词书随机抽取，一组即一段旅程。</span></div>
          <div><b>读得进去，才记得住</b><span>纸白温润、夜航沉静，排版为长时间阅读而设计。</span></div>
        </div>
      </section>

      <section class="m-features" id="features">
        <div class="m-section-head m-reveal">
          <div class="m-eyebrow">01 — 03 / ESSENTIALS</div>
          <h2>三件小事，<br>让背词轻盈起来</h2>
        </div>
        <div class="m-feature m-reveal">
          <span class="m-num">01</span>
          <div>
            <h3>十词一组 · 随机抽取</h3>
            <p>按当前词书随机抽 10 个词为一组，不按遗忘曲线、不设每日目标。最后一组可能不足十词，照样翻开就背。</p>
          </div>
        </div>
        <div class="m-feature m-reveal">
          <span class="m-num">02</span>
          <div>
            <h3>标熟 · 先过 · 收藏</h3>
            <p>认识了就标熟，永不再见；临时跳过用先过，只跳本轮；喜欢的收进私人词书。</p>
          </div>
        </div>
        <div class="m-feature m-reveal">
          <span class="m-num">03</span>
          <div>
            <h3>英美双音 · 在线朗读</h3>
            <p>英美音标同时呈现，点击喇叭即可朗读。音频由服务端提供，需要联网加载。</p>
          </div>
        </div>
      </section>

      <section class="m-book-sec" id="book">
        <div class="m-section-head m-reveal">
          <div class="m-eyebrow">Turn the page</div>
          <h2>翻开，<br>是另一段旅程</h2>
        </div>
        <div class="m-book-shell m-reveal" :class="{ open: bookOpen }" @click="bookOpen = !bookOpen">
          <div class="m-book-inner">
            <div class="m-book-face m-cover">
              <span class="m-tag">当前在读</span>
              <h3>高中核心词</h3>
              <p>高考必备核心 3500 词，覆盖考纲全部词汇，按频率与难度精心编排。</p>
              <div class="m-cover-progress">
                <div class="m-ring" style="--p:37%"><span><b>37%</b><small>完成</small></span></div>
                <div><span>累计学习</span><b>1,284 / 3,500</b><span>当前轮次 · 第 3 轮</span></div>
              </div>
              <div class="m-flip-hint">轻点翻开 <span>→</span></div>
            </div>
            <div class="m-book-face m-inside">
              <div class="m-inside-head">
                <span>翻开之后</span>
                <button type="button" @click.stop="bookOpen = false">收起</button>
              </div>
              <div class="m-inside-progress">
                <div class="m-ring" style="--p:37%"><span><b>37%</b><small>完成</small></span></div>
                <div><span>累计学习</span><b>1,284 / 3,500</b><span>当前轮次 · 第 3 轮</span></div>
              </div>
              <div class="m-book-actions">
                <button class="m-action primary" type="button" @click.stop="goShelf">继续背 <span>→</span></button>
                <button class="m-action" type="button" @click.stop="goShelf">查看全部单词</button>
                <button class="m-action" type="button" @click.stop="goShelf">收藏夹</button>
                <button class="m-action" type="button" @click.stop="goShelf">熟词本</button>
                <button class="m-action quiet" type="button" @click.stop="goShelf">换一本书</button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section class="m-finale m-reveal">
        <h2>开始你的<br><em>成神之路</em></h2>
        <p>不需要注册，不需要承诺。选一本词书，翻开第一组十词。</p>
        <button class="m-cta" type="button" @click="goShelf">现在就试试 <span>→</span></button>
      </section>
    </main>

    <footer class="m-foot">
      <div class="m-foot-brand">神也背单词</div>
      <div class="m-foot-links">
        <a href="http://godalsoword.top/wiki/" target="_blank" rel="noopener">星河设定集</a>
        <button type="button" @click="askAdmin">星河后台</button>
      </div>
      <small>深空轨道视觉 · v{{ APP_VERSION }}</small>
    </footer>

    <div v-if="showAdminGate" class="m-gate-mask" @click.self="closeAdmin">
      <form class="m-gate-card" @submit.prevent="confirmAdmin">
        <p class="m-gate-kicker">星河后台 / GATE</p>
        <h3>请输入通行码</h3>
        <p class="m-gate-help">这里只给值守的人。</p>
        <input v-model="adminPass" type="password" inputmode="text" autocomplete="current-password" placeholder="通行码" />
        <div class="m-gate-actions">
          <button type="button" @click="closeAdmin">取消</button>
          <button type="submit">进入后台 ↗</button>
        </div>
      </form>
    </div>
  </div>
</template>

<style scoped>
.mobile-landing {
  --bg: #07090e;
  --surface: #10131b;
  --surface-2: #171b25;
  --ink: #f4f6fb;
  --muted: #aab4cc;
  --dim: #6d7897;
  --line: rgba(255,255,255,.11);
  --accent: #8fb4ff;
  --accent-2: #c9b8ff;
  --ease: cubic-bezier(.2,.7,.2,1);
  min-height: 100dvh;
  overflow-x: hidden;
  background: var(--bg);
  color: var(--ink);
  font-family: var(--font-sans);
  line-height: 1.6;
}
.mobile-landing * { box-sizing: border-box; }
.mobile-landing a { color: inherit; text-decoration: none; }
.mobile-landing button { font: inherit; }
.mobile-landing svg { display: block; }
.m-nav { position: sticky; top: 0; z-index: 30; height: 64px; padding: 0 18px; display: flex; align-items: center; justify-content: space-between; gap: 12px; background: rgba(7,9,14,.84); border-bottom: 1px solid var(--line); backdrop-filter: blur(18px); -webkit-backdrop-filter: blur(18px); }
.m-brand { display: flex; align-items: center; gap: 9px; font-size: 15px; font-weight: 700; letter-spacing: .02em; }
.m-brand svg { width: 20px; height: 20px; color: #9FBBFF; filter: drop-shadow(0 0 8px rgba(143,180,255,.48)); }
.m-github { display: flex; align-items: center; gap: 7px; color: var(--muted); font-size: 12px; }
.m-github svg { width: 19px; height: 19px; }
.m-github span { letter-spacing: .01em; }
.m-hero { padding: 0 0 54px; }
.m-video-frame { width: 100%; aspect-ratio: 16 / 9; background: #000; border-bottom: 1px solid var(--line); }
.m-video-frame video { display: block; width: 100%; height: 100%; object-fit: contain; filter: grayscale(.10) contrast(1.04) brightness(.88); }
.m-hero-copy { padding: 34px 22px 0; }
.m-hero-copy, .m-manifesto, .m-features, .m-book-sec, .m-finale { width: 100%; max-width: 100%; }
.m-kicker, .m-eyebrow { color: var(--accent); font-family: var(--font-mono); font-size: 10px; letter-spacing: .24em; text-transform: uppercase; }
.m-kicker { margin-bottom: 17px; }
.m-hero h1 { margin: 0; font-family: var(--font-serif); font-size: clamp(52px, 14vw, 72px); line-height: 1.03; font-weight: 900; letter-spacing: -.01em; }
.m-hero h1 span {
  position: relative;
  display: inline-block;
  isolation: isolate;
  color: #f4f6fb;
  -webkit-text-fill-color: #f4f6fb;
}
.m-hero h1 span::before {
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
.m-hero h1 span::after {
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
  .m-hero h1 span::before,
  .m-hero h1 span::after { display: none; }
}
@media (prefers-reduced-motion: reduce) {
  .m-hero h1 span::before { animation: none; opacity: .22; }
  .m-hero h1 span::after { animation: none; background-position: 50% 50%; }
}
.m-hero p { margin: 21px 0 0; color: var(--muted); font-size: 15px; font-weight: 300; line-height: 1.85; }
.m-hero p, .m-manifesto p, .m-feature p, .m-cover > p, .m-finale p { overflow-wrap: anywhere; }
.m-actions { display: flex; align-items: center; gap: 18px; flex-wrap: wrap; margin-top: 26px; }
.m-cta { display: inline-flex; align-items: center; gap: 10px; border: 0; border-radius: 99px; padding: 13px 23px; background: var(--ink); color: #0b0d12; font-size: 14px; font-weight: 700; cursor: pointer; }
.m-cta span { transition: transform .25s var(--ease); }
.m-cta:active span { transform: translateX(3px); }
.m-link { color: var(--muted); font-size: 13px; }
.m-meta { display: flex; gap: 26px; margin-top: 29px; padding-top: 17px; border-top: 1px solid var(--line); }
.m-meta div { display: flex; flex-direction: column; gap: 3px; }
.m-meta small { color: var(--dim); font-family: var(--font-mono); font-size: 9px; letter-spacing: .14em; text-transform: uppercase; }
.m-meta b { font-size: 13px; font-weight: 600; }
.m-manifesto, .m-features, .m-book-sec, .m-finale { padding: 86px 22px 0; }
.m-manifesto { padding-bottom: 82px; border-top: 1px solid var(--line); }
.m-manifesto p { margin: 26px 0 0; font-size: clamp(27px, 7.2vw, 38px); font-weight: 300; line-height: 1.45; letter-spacing: -.01em; }
.m-manifesto p em { color: var(--accent-2); font-style: normal; font-weight: 500; }
.m-values { margin-top: 38px; display: grid; gap: 19px; padding-top: 24px; border-top: 1px solid var(--line); }
.m-values div { display: grid; gap: 5px; }
.m-values b { font-size: 13px; font-weight: 600; }
.m-values span { color: var(--dim); font-size: 12px; line-height: 1.75; }
.m-section-head { margin-bottom: 35px; }
.m-section-head h2 { margin: 17px 0 0; font-size: 32px; line-height: 1.2; font-weight: 600; letter-spacing: -.03em; }
.m-feature { display: grid; grid-template-columns: 31px 1fr; gap: 12px; padding: 24px 0; border-top: 1px solid var(--line); }
.m-feature > div { min-width: 0; }
.m-feature:last-child { border-bottom: 1px solid var(--line); }
.m-num { color: var(--dim); font-family: var(--font-mono); font-size: 11px; padding-top: 4px; }
.m-feature h3 { margin: 0 0 8px; font-size: 18px; font-weight: 600; letter-spacing: -.01em; }
.m-feature p { margin: 0; color: var(--muted); font-size: 13px; font-weight: 300; line-height: 1.85; }
.m-book-sec { padding-bottom: 88px; }
.m-book-shell { height: 430px; perspective: 1400px; cursor: pointer; touch-action: manipulation; }
.m-book-shell { width: 100%; max-width: 100%; }
.m-book-inner { position: relative; width: 100%; height: 100%; transform-style: preserve-3d; transition: transform .75s var(--ease); }
.m-book-shell.open .m-book-inner { transform: rotateY(180deg); }
.m-book-face { position: absolute; inset: 0; display: flex; flex-direction: column; padding: 24px 22px 20px; backface-visibility: hidden; -webkit-backface-visibility: hidden; border-radius: 12px; box-shadow: 0 22px 50px rgba(0,0,0,.35); }
.m-cover { background: linear-gradient(155deg,#faf6ec,#eee5d2); color: #1c2622; }
.m-inside { transform: rotateY(180deg); background: linear-gradient(155deg,#fbf7ee,#efe7d6); color: #1c2622; }
.m-tag { align-self: flex-start; padding: 4px 11px; border-radius: 20px; background: #dcece5; color: #20685a; font-size: 10px; font-weight: 600; }
.m-cover h3 { margin: 20px 0 10px; font-family: var(--font-serif); font-size: 34px; line-height: 1.1; font-weight: 900; }
.m-cover > p { margin: 0; max-width: 250px; color: #6b6456; font-size: 12px; line-height: 1.85; }
.m-cover-progress, .m-inside-progress { display: flex; align-items: center; gap: 14px; margin-top: auto; padding-top: 24px; }
.m-ring { --p: 0%; position: relative; flex: none; width: 78px; height: 78px; border-radius: 50%; display: grid; place-items: center; background: conic-gradient(#20685a var(--p), #ded7c6 0); }
.m-ring::before { content: ""; position: absolute; inset: 6px; border-radius: 50%; background: #fbf6ec; border: 1px solid #e5ddce; }
.m-ring span { position: relative; z-index: 1; display: flex; flex-direction: column; align-items: center; }
.m-ring b { color: #20685a; font-family: var(--font-mono); font-size: 17px; line-height: 1; font-weight: 700; }
.m-ring small { margin-top: 4px; color: #8a8172; font-size: 8px; }
.m-cover-progress > div:last-child, .m-inside-progress > div:last-child { display: flex; flex-direction: column; gap: 4px; color: #6b6456; font-size: 10px; }
.m-cover-progress > div:last-child b, .m-inside-progress > div:last-child b { color: #1c2622; font-family: var(--font-mono); font-size: 13px; }
.m-flip-hint { margin-top: 18px; color: #8a8172; font-family: var(--font-mono); font-size: 10px; letter-spacing: .05em; }
.m-flip-hint span { margin-left: 5px; color: #20685a; }
.m-inside-head { display: flex; justify-content: space-between; align-items: center; font-family: var(--font-serif); font-size: 21px; font-weight: 700; }
.m-inside-head button { border: 0; background: transparent; color: #8a8172; font-family: var(--font-sans); font-size: 11px; padding: 4px 0; cursor: pointer; }
.m-inside-progress { margin-top: 18px; margin-bottom: 16px; padding-top: 0; }
.m-book-actions { display: grid; gap: 7px; margin-top: auto; }
.m-action { display: flex; align-items: center; justify-content: space-between; width: 100%; min-height: 35px; padding: 7px 12px; border: 1px solid #e2dacb; border-radius: 8px; background: #fffdf7; color: #2c3833; font-size: 12px; font-weight: 600; text-align: left; cursor: pointer; }
.m-action.primary { border-color: transparent; background: #20685a; color: #fff; }
.m-action.quiet { border-color: transparent; background: transparent; color: #8a8172; font-weight: 400; }
.m-finale { padding-bottom: 80px; text-align: center; background: radial-gradient(ellipse 80% 60% at 50% 100%, rgba(80,100,180,.18), transparent 70%); }
.m-finale h2 { margin: 0; font-family: var(--font-serif); font-size: 46px; line-height: 1.08; font-weight: 900; letter-spacing: -.02em; }
.m-finale h2 em { color: transparent; background: linear-gradient(100deg,#cfe0ff,#fff 50%,#d9ccff); -webkit-background-clip: text; background-clip: text; font-style: normal; }
.m-finale p { margin: 18px auto 0; max-width: 300px; color: var(--muted); font-size: 14px; font-weight: 300; line-height: 1.8; }
.m-finale .m-cta { margin-top: 25px; }
.m-foot { padding: 27px 22px calc(30px + env(safe-area-inset-bottom)); border-top: 1px solid var(--line); display: grid; gap: 13px; }
.m-foot-brand { font-size: 14px; font-weight: 700; }
.m-foot-links { display: flex; gap: 20px; }
.m-foot-links a, .m-foot-links button { border: 0; padding: 0; background: transparent; color: var(--dim); font-size: 12px; cursor: pointer; }
.m-foot-links a:active, .m-foot-links button:active { color: var(--ink); }
.m-foot small { color: var(--dim); font-family: var(--font-mono); font-size: 9px; letter-spacing: .08em; }
.m-gate-mask { position: fixed; inset: 0; z-index: 100; display: grid; place-items: center; padding: 24px; background: rgba(7,9,14,.78); backdrop-filter: blur(12px); }
.m-gate-card { width: 100%; padding: 28px 24px; border: 1px solid rgba(255,255,255,.16); border-radius: 13px; background: #10131b; color: var(--ink); box-shadow: 0 30px 90px rgba(0,0,0,.6); }
.m-gate-kicker { margin: 0 0 12px; color: var(--accent); font-family: var(--font-mono); font-size: 9px; letter-spacing: .18em; }
.m-gate-card h3 { margin: 0 0 8px; font-size: 21px; }
.m-gate-help { margin: 0 0 22px; color: var(--muted); font-size: 12px; }
.m-gate-card input { width: 100%; height: 43px; padding: 0 12px; border: 1px solid rgba(255,255,255,.2); border-radius: 7px; outline: 0; background: rgba(255,255,255,.05); color: var(--ink); font-size: 15px; }
.m-gate-actions { display: flex; gap: 8px; margin-top: 15px; }
.m-gate-actions button { flex: 1; min-height: 41px; border-radius: 7px; border: 1px solid rgba(255,255,255,.2); background: transparent; color: var(--muted); font-size: 12px; cursor: pointer; }
.m-gate-actions button[type="submit"] { border-color: 0; background: var(--ink); color: #0b0d12; font-weight: 700; }
@media (min-width: 600px) {
  .m-hero-copy, .m-manifesto, .m-features, .m-book-sec, .m-finale { max-width: 560px; margin-left: auto; margin-right: auto; }
  .m-video-frame { max-width: 720px; margin: 0 auto; }
  .m-book-shell { max-width: 390px; margin: 0 auto; }
}
</style>
