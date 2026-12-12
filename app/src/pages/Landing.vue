<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { showToast } from 'vant'
import { ArrowUpRight, Github, LockKeyhole, Play, RotateCw } from 'lucide-vue-next'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import PhoneticText from '../components/PhoneticText.vue'
import { resolveAssetUrl } from '../api/http'

gsap.registerPlugin(ScrollTrigger)

const router = useRouter()
const root = ref<HTMLElement | null>(null)
const narrow = ref(false)
const reduceMotion = ref(false)
const nextSection = ref<HTMLElement | null>(null)
const showAdminGate = ref(false)
const adminPass = ref('')
const flipping = ref(false)
const wordIndex = ref(0)
const heroVideo = ref<HTMLVideoElement | null>(null)
const videoPlaying = ref(false)
const videoFailed = ref(false)

const words = [
  { word: 'abandon', uk: '/əˈbændən/', us: '/əˈbændən/', pos: 'v.', meaning: '放弃；抛弃；离开' },
  { word: 'ephemeral', uk: '/ɪˈfemərəl/', us: '/ɪˈfemərəl/', pos: 'adj.', meaning: '短暂的；转瞬即逝的' },
  { word: 'resilient', uk: '/rɪˈzɪliənt/', us: '/rɪˈzɪliənt/', pos: 'adj.', meaning: '有韧性的；能迅速恢复的' },
  { word: 'serendipity', uk: '/ˌserənˈdɪpəti/', us: '/ˌserənˈdɪpəti/', pos: 'n.', meaning: '意外发现珍奇事物的运气' },
  { word: 'luminous', uk: '/ˈluːmɪnəs/', us: '/ˈluːmɪnəs/', pos: 'adj.', meaning: '发光的；明亮的' },
  { word: 'wander', uk: '/ˈwɒndə/', us: '/ˈwɑːndər/', pos: 'v.', meaning: '漫游；徘徊；走神' }
]

const currentWord = computed(() => words[wordIndex.value])
const videoSrc = computed(() => resolveAssetUrl(narrow.value ? '/media/night-720.mp4' : '/media/night-1080.mp4'))
const posterSrc = resolveAssetUrl('/media/night-poster.jpg')

let narrowQuery: MediaQueryList | null = null
let motionQuery: MediaQueryList | null = null
let gsapContext: ReturnType<typeof gsap.context> | null = null

function syncLayout() {
  narrow.value = narrowQuery?.matches ?? false
  reduceMotion.value = motionQuery?.matches ?? false
}

async function tryPlayVideo() {
  const video = heroVideo.value
  if (!video) return
  try {
    await video.play()
  } catch {
    videoPlaying.value = false
  }
}

async function playHeroVideo() {
  const video = heroVideo.value
  if (!video) return
  videoFailed.value = false
  try {
    await video.play()
  } catch {
    videoFailed.value = true
    videoPlaying.value = false
  }
}

function onVideoPlay() {
  videoPlaying.value = true
  videoFailed.value = false
}

function onVideoPause() {
  videoPlaying.value = false
}

function onVideoError() {
  videoFailed.value = true
  videoPlaying.value = false
}

function nextWord() {
  if (flipping.value) return
  flipping.value = true
  window.setTimeout(() => {
    wordIndex.value = (wordIndex.value + 1) % words.length
    flipping.value = false
  }, 180)
}

function scrollToNext() {
  nextSection.value?.scrollIntoView({ behavior: reduceMotion.value ? 'auto' : 'smooth', block: 'start' })
}

function goShelf() {
  router.push('/shelf')
}

function openWiki() {
  window.open('http://godalsoword.top/wiki/', '_blank', 'noopener')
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
  window.open('http://godalsoword.top/wiki/admin/login', '_blank', 'noopener')
}

function closeAdmin() {
  showAdminGate.value = false
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') closeAdmin()
}

onMounted(() => {
  narrowQuery = window.matchMedia('(max-width: 760px)')
  motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
  syncLayout()
  narrowQuery.addEventListener('change', syncLayout)
  motionQuery.addEventListener('change', syncLayout)
  window.addEventListener('keydown', onKeydown)
  nextTick(() => {
    void tryPlayVideo()
    if (!reduceMotion.value) {
      gsapContext = gsap.context(() => {
        const tl = gsap.timeline({ defaults: { ease: 'power3.out' } })
        tl.from('.brand-line', { autoAlpha: 0, y: 10, duration: .35 })
          .from('.hero-title', { autoAlpha: 0, y: 22, filter: 'blur(7px)', duration: .8 }, '-=.1')
          .from('.hero-sub', { autoAlpha: 0, y: 10, duration: .4 }, '-=.5')
          .from('.hero-film', { autoAlpha: 0, y: 18, scale: .975, duration: .7 }, '-=.35')
          .from('.scroll-cue', { autoAlpha: 0, y: 8, duration: .35 }, '-=.3')
          .from('.hero-links', { autoAlpha: 0, x: 12, duration: .4 }, '-=.3')
        gsap.to('.hero-film', {
          yPercent: 4,
          ease: 'none',
          scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true }
        })
        gsap.from('.word-ticket', {
          autoAlpha: 0, y: 34, rotate: -1.2, duration: .7,
          scrollTrigger: { trigger: '.night-stage', start: 'top 82%' }
        })
        gsap.from('.stage-copy', {
          autoAlpha: 0, y: 24, duration: .6,
          scrollTrigger: { trigger: '.night-stage', start: 'top 82%' }
        })
      }, root.value || undefined)
    }
  })
})

onBeforeUnmount(() => {
  narrowQuery?.removeEventListener('change', syncLayout)
  motionQuery?.removeEventListener('change', syncLayout)
  window.removeEventListener('keydown', onKeydown)
  gsapContext?.revert()
})
</script>

<template>
  <div ref="root" class="landing">
    <section class="hero">
      <a class="corner-github" href="https://github.com/WxhnQuXihe/Quick-Word-Memorization" target="_blank" rel="noopener" aria-label="打开 Shorthand GitHub 仓库">
        <Github :size="15" :stroke-width="1.8" />
        <span>GitHub</span>
        <ArrowUpRight :size="12" :stroke-width="1.8" />
      </a>
      <div class="hero-grain" aria-hidden="true"></div>
      <div class="hero-inner">
        <div class="brand-line">
          <span class="brand-name">SHORTHAND</span>
          <span class="brand-sep">/</span>
          <span>夜读 001</span>
        </div>

        <h1 class="hero-title">神也背单词</h1>
        <p class="hero-sub">给每一个还醒着的灵魂，一小块安静的记忆。</p>

        <div class="hero-film">
          <video
            ref="heroVideo"
            :key="videoSrc"
            :src="videoSrc"
            :poster="posterSrc"
            autoplay
            muted
            loop
            playsinline
            preload="auto"
            class="hero-video"
            aria-label="神也背单词深夜频道影像"
            @play="onVideoPlay"
            @pause="onVideoPause"
            @error="onVideoError"
            @loadeddata="tryPlayVideo"
            @canplay="tryPlayVideo"
          ></video>
          <button v-if="!videoPlaying" type="button" class="video-play" :aria-label="videoFailed ? '影像暂不可用，点击重试' : '播放影像'" @click="playHeroVideo">
            <Play :size="15" fill="currentColor" />
            <span>{{ videoFailed ? '影像暂不可用，点击重试' : '播放影像' }}</span>
          </button>
          <div class="film-corners" aria-hidden="true"></div>
        </div>

        <button class="scroll-cue" type="button" aria-label="向下滑到今晚的词签" @click="scrollToNext">
          <span class="scroll-seal">神</span>
          <span class="scroll-copy">往下滑</span>
          <span class="scroll-line" aria-hidden="true"></span>
        </button>
      </div>

      <div class="hero-links" aria-label="相关入口">
        <button type="button" class="channel-link" @click="openWiki">
          <span class="channel-label">星河设定集</span>
          <ArrowUpRight :size="14" :stroke-width="1.8" />
        </button>
        <button type="button" class="channel-link" @click="askAdmin">
          <span class="channel-label">星河后台</span>
          <LockKeyhole :size="13" :stroke-width="1.8" />
        </button>
      </div>
    </section>

    <main ref="nextSection" class="night-stage">
      <div class="stage-inner">
        <div class="stage-kicker"><span>NIGHT WORD</span><span>001 / 006</span></div>
        <div class="stage-head">
          <h2>今晚，先记住一个词</h2>
          <p>不用计划，不用打卡。抽一张词签，看看今晚的记忆落在哪里。</p>
        </div>

        <div class="stage-grid">
          <button type="button" class="word-ticket" :class="{ flipping }" aria-label="换一个词" @click="nextWord">
            <span class="ticket-index">NO. {{ String(wordIndex + 1).padStart(3, '0') }}</span>
            <span class="ticket-word">{{ currentWord.word }}</span>
            <PhoneticText :uk="currentWord.uk" :us="currentWord.us" />
            <span class="ticket-meaning"><b>{{ currentWord.pos }}</b> {{ currentWord.meaning }}</span>
            <span class="ticket-refresh">再抽一张 ↻</span>
          </button>

          <div class="stage-copy">
            <p class="stage-note">“记不住”不是你的错，<br />只是还没遇见合适的夜晚。</p>
            <button class="primary-cta" type="button" @click="goShelf">
              <span>现在就试试</span>
              <span aria-hidden="true">↗</span>
            </button>
            <p class="stage-foot">已有词书 · 随时开始 · 不设每日目标</p>
          </div>
        </div>

        <footer class="landing-footer">
          <span>神也背单词 · SHORTHAND</span>
          <span>a quiet place for noisy minds</span>
        </footer>
      </div>
    </main>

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
.landing { min-height: 100vh; background: var(--paper); color: var(--ink); }
.hero {
  position: relative;
  min-height: 100svh;
  display: flex;
  align-items: center;
  overflow: hidden;
  background: #080807;
  color: #f4efe5;
}
.hero-grain {
  position: absolute;
  inset: 0;
  pointer-events: none;
  opacity: .14;
  background-image: radial-gradient(rgba(255,255,255,.55) .55px, transparent .55px);
  background-size: 7px 7px;
  mask-image: linear-gradient(to bottom, black, transparent 80%);
}
.corner-github {
  position: absolute; z-index: 4; top: 26px; right: 32px;
  display: inline-flex; align-items: center; gap: 9px; padding: 9px 11px;
  border: 1px solid rgba(244,239,229,.22); background: #151412;
  color: rgba(244,239,229,.78); text-decoration: none;
  font-family: ui-monospace, "Cascadia Code", Consolas, monospace;
  font-size: 9px; letter-spacing: .12em; text-transform: uppercase;
  box-shadow: 4px 4px 0 rgba(213,96,74,.22), 0 12px 30px rgba(0,0,0,.24);
  transition: transform .2s ease, box-shadow .2s ease, border-color .2s ease;
}
.corner-github-mark {
  display: grid; place-items: center; width: 20px; height: 20px;
  border: 1px solid rgba(244,239,229,.22); border-radius: 50%;
  color: #ffb09d; font-size: 8px; letter-spacing: 0;
}
.corner-github:hover {
  transform: translate(-2px, -2px);
  border-color: rgba(255,176,157,.8);
  box-shadow: 7px 7px 0 rgba(213,96,74,.3), 0 16px 34px rgba(0,0,0,.3);
}
.corner-github:active { transform: translate(1px, 1px); box-shadow: 2px 2px 0 rgba(213,96,74,.2); }
.hero-inner {
  position: relative;
  z-index: 1;
  width: min(1160px, 100%);
  margin: 0 auto;
  padding: 58px 24px 24px;
  text-align: center;
}
.brand-line {
  display: inline-flex; align-items: center; gap: 9px;
  color: rgba(244,239,229,.55);
  font-family: ui-monospace, "Cascadia Code", Consolas, monospace;
  font-size: 10px; letter-spacing: .1em;
}
.brand-name { color: #f4efe5; }
.brand-sep { color: #d5604a; }
.hero-title {
  margin: 12px 0 8px;
  font-family: var(--font-serif);
  font-size: clamp(48px, 9.6vw, 116px);
  font-weight: 500;
  line-height: .98;
  letter-spacing: -.09em;
  background: linear-gradient(105deg, #ff5d6c 2%, #ffb35c 26%, #ecf58a 51%, #79e8d1 73%, #b596ff 98%);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  filter: drop-shadow(0 0 24px rgba(255, 104, 93, .18));
}
.hero-sub {
  margin: 0 auto;
  max-width: 420px;
  color: rgba(244,239,229,.54);
  font-size: clamp(11px, 1.3vw, 14px);
  letter-spacing: .1em;
}
.hero-film {
  position: relative;
  width: min(850px, 92vw);
  height: min(43svh, 440px);
  margin: 18px auto 0;
  overflow: hidden;
  border: 1px solid rgba(255,255,255,.16);
  background: #111;
  box-shadow: 10px 12px 0 rgba(213,96,74,.16), 0 30px 90px rgba(0,0,0,.52), inset 0 0 0 1px rgba(255,255,255,.06);
  transform: perspective(1400px) rotateX(1.4deg);
  transition: transform .35s ease, box-shadow .35s ease;
}
.hero-film:hover { transform: perspective(1400px) rotateX(.4deg) translateY(-3px); box-shadow: 14px 17px 0 rgba(213,96,74,.2), 0 36px 100px rgba(0,0,0,.58); }
.hero-video, .hero-poster { width: 100%; height: 100%; display: block; object-fit: cover; }
.hero-poster { background-position: center; background-size: cover; filter: grayscale(1) contrast(1.12); }
.hero-video { filter: grayscale(1) contrast(1.08); }
.video-play {
  position: absolute; left: 50%; top: 50%; z-index: 2; transform: translate(-50%, -50%);
  display: inline-flex; align-items: center; gap: 10px; padding: 11px 16px;
  border: 1px solid rgba(244,239,229,.38); background: rgba(8,8,7,.48);
  color: rgba(244,239,229,.86); cursor: pointer; font-size: 11px; letter-spacing: .1em;
  backdrop-filter: blur(5px);
}
.video-play:hover { border-color: #ffb09d; color: #ffb09d; }
.video-play-icon { color: #ffb09d; font-size: 12px; }
.film-corners { position: absolute; inset: 0; pointer-events: none; background: linear-gradient(180deg, rgba(0,0,0,.15), transparent 22%, transparent 75%, rgba(0,0,0,.38)); }
.film-corners::before, .film-corners::after { content: ''; position: absolute; top: 14px; width: 8px; height: 8px; border-top: 1px solid rgba(255,255,255,.5); }
.film-corners::before { left: 14px; border-left: 1px solid rgba(255,255,255,.5); }
.film-corners::after { right: 14px; border-right: 1px solid rgba(255,255,255,.5); }
.scroll-cue {
  display: inline-flex; align-items: center; gap: 9px;
  margin: 15px auto 0; padding: 4px 8px;
  border: 0; background: transparent; color: rgba(244,239,229,.58); cursor: pointer;
  font-size: 10px; letter-spacing: .14em;
}
.scroll-cue:hover { color: #f4efe5; }
.scroll-seal {
  display: grid; place-items: center; width: 42px; height: 42px;
  border: 1px solid rgba(244,239,229,.5); background: #f4efe5; color: #171615;
  border-radius: 50%; font-family: "STKaiti", "KaiTi", "Songti SC", serif;
  font-size: 26px; font-weight: 500; line-height: 1;
  box-shadow: 3px 3px 0 rgba(213,96,74,.18);
  transform: rotate(-3deg);
}
.scroll-line { width: 28px; height: 1px; background: rgba(244,239,229,.28); }
.hero-links { position: absolute; z-index: 2; top: 50%; right: clamp(20px, 4vw, 56px); transform: translateY(-50%); display: flex; flex-direction: column; gap: 10px; }
.hero-links .channel-link {
  min-width: 132px; padding: 12px 13px; color: rgba(244,239,229,.72); border: 1px solid rgba(244,239,229,.2);
  background: #151412; box-shadow: 4px 4px 0 rgba(0,0,0,.3);
  transition: transform .18s ease, box-shadow .18s ease, border-color .18s ease;
}
.hero-links .channel-link:hover { color: #ffb09d; border-color: rgba(255,176,157,.8); transform: translate(-2px, -2px); box-shadow: 6px 6px 0 rgba(213,96,74,.22); }
.hero-links .channel-link:active { transform: translate(1px, 1px); box-shadow: 2px 2px 0 rgba(0,0,0,.2); }

.night-stage { position: relative; background: var(--paper); color: var(--ink); }
.stage-inner { width: min(1160px, 100%); margin: 0 auto; padding: 72px 24px 54px; }
.stage-kicker { display: flex; justify-content: space-between; border-bottom: 1px solid var(--line); padding-bottom: 10px; color: var(--muted); font-family: ui-monospace, monospace; font-size: 10px; letter-spacing: .15em; }
.stage-head { display: flex; align-items: flex-end; justify-content: space-between; gap: 24px; margin: 30px 0 34px; }
.stage-head h2 { margin: 0; font-family: var(--font-serif); font-size: clamp(28px, 4vw, 47px); font-weight: 500; letter-spacing: -.06em; }
.stage-head p { max-width: 330px; margin: 0; color: var(--muted); font-size: 13px; line-height: 1.8; }
.stage-grid { display: grid; grid-template-columns: minmax(0, .9fr) minmax(0, 1.1fr); gap: 48px; align-items: center; }
.word-ticket {
  position: relative; display: flex; flex-direction: column; align-items: flex-start; min-height: 325px; padding: 27px 30px 25px;
  border: 1px solid #d8cdbc; background: #fffdf8; color: var(--ink); text-align: left; cursor: pointer; overflow: hidden;
  box-shadow: 12px 12px 0 rgba(180,67,47,.075); transition: transform .25s ease, box-shadow .25s ease;
}
.word-ticket::before { content: ''; position: absolute; inset: 0; pointer-events: none; background: linear-gradient(135deg, rgba(180,67,47,.05), transparent 34%); }
.word-ticket:hover { transform: translateY(-4px) rotate(-.6deg); box-shadow: 16px 18px 0 rgba(180,67,47,.1); }
.word-ticket.flipping { animation: ticket-flip .36s ease; }
.ticket-index { color: var(--muted); font-family: ui-monospace, monospace; font-size: 10px; letter-spacing: .12em; }
.ticket-word { margin: 26px 0 8px; font-family: "Iowan Old Style", "Palatino Linotype", Georgia, serif; font-size: clamp(42px, 6vw, 70px); line-height: .95; letter-spacing: -.06em; }
.ticket-meaning { margin-top: 23px; max-width: 300px; color: #3f382f; font-size: 13px; line-height: 1.75; }
.ticket-meaning b { color: var(--accent); font-family: Georgia, serif; font-weight: 400; }
.ticket-refresh { margin-top: auto; padding-top: 22px; color: var(--accent); font-size: 11px; letter-spacing: .08em; }
.stage-copy { padding: 24px 0; }
.stage-note { margin: 0 0 40px; color: #423a31; font-family: var(--font-serif); font-size: clamp(21px, 2.6vw, 30px); line-height: 1.55; letter-spacing: -.04em; }
.primary-cta {
  display: inline-flex; align-items: center; justify-content: space-between; gap: 40px; min-width: 210px; padding: 15px 19px;
  border: 1px solid #17130f; background: #17130f; color: #fffaf0; cursor: pointer; font-size: 13px; letter-spacing: .04em;
  box-shadow: 5px 5px 0 rgba(180,67,47,.36), 0 14px 30px rgba(44,34,24,.18);
  transform: translateY(-1px); transition: transform .18s ease, box-shadow .18s ease, background .2s, color .2s;
}
.primary-cta:hover { background: var(--accent); border-color: var(--accent); transform: translateY(-3px); box-shadow: 7px 8px 0 rgba(180,67,47,.34), 0 18px 34px rgba(44,34,24,.2); }
.primary-cta:active { transform: translateY(2px); box-shadow: 2px 2px 0 rgba(180,67,47,.28); }
.stage-foot { margin: 18px 0 0; color: var(--muted); font-size: 10px; letter-spacing: .08em; }
.landing-footer { display: flex; justify-content: space-between; gap: 20px; margin-top: 20px; padding-top: 16px; border-top: 1px solid var(--line); color: #9a9285; font-family: ui-monospace, monospace; font-size: 9px; letter-spacing: .08em; text-transform: uppercase; }

.gate-mask { position: fixed; inset: 0; z-index: 50; display: grid; place-items: center; padding: 20px; background: rgba(8,8,7,.72); backdrop-filter: blur(4px); }
.gate-card { width: min(390px, 100%); padding: 28px; background: var(--surface); border: 1px solid var(--line); box-shadow: 16px 20px 0 rgba(0,0,0,.15); }
.gate-kicker { margin: 0 0 18px; color: var(--accent); font-family: ui-monospace, monospace; font-size: 9px; letter-spacing: .15em; }
.gate-card h3 { margin: 0 0 6px; font-family: "Songti SC", serif; font-size: 27px; font-weight: 500; letter-spacing: -.05em; }
.gate-help { margin: 0 0 20px; color: var(--muted); font-size: 12px; }
.gate-card input { width: 100%; padding: 12px 13px; border: 1px solid var(--line); background: var(--paper); color: var(--ink); outline: 0; font: inherit; }
.gate-card input:focus { border-color: var(--accent); }
.gate-actions { display: flex; justify-content: flex-end; gap: 16px; margin-top: 18px; }
.gate-actions button { border: 0; background: transparent; cursor: pointer; padding: 7px 0; font-size: 12px; }
.gate-cancel { color: var(--muted); }
.gate-enter { color: var(--accent); }
@keyframes ticket-flip { 0% { transform: rotateY(0); opacity: 1; } 50% { transform: rotateY(8deg); opacity: .55; } 100% { transform: rotateY(0); opacity: 1; } }

@media (max-width: 760px) {
  .hero { flex-direction: column; justify-content: center; }
  .hero-inner { padding: 24px 18px 18px; }
  .hero-title { font-size: clamp(47px, 14vw, 72px); }
  .hero-film { width: 100%; height: min(38svh, 300px); margin-top: 16px; }
  .hero-links { position: static; transform: none; flex-direction: row; justify-content: center; gap: 18px; margin-top: 12px; }
  .hero-links .channel-link { min-width: 0; color: rgba(244,239,229,.62); }
  .stage-inner { padding: 48px 18px 38px; }
  .stage-head { display: block; margin: 22px 0 26px; }
  .stage-head p { margin-top: 14px; }
  .stage-grid { display: block; }
  .word-ticket { min-height: 280px; padding: 22px 22px 20px; }
  .stage-copy { padding-top: 34px; }
  .stage-note { margin-bottom: 26px; }
  .landing-footer { display: block; line-height: 1.9; }
  .landing-footer span { display: block; }
}
@media (prefers-reduced-motion: reduce) {
  .word-ticket, .primary-cta { transition: none; }
  .word-ticket { transform: none !important; }
}
</style>
