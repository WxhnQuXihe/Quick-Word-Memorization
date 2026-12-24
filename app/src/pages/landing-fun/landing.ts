/* eslint-disable */
// @ts-nocheck
/* 神也背单词 · 官网落地页（纸白 ⇄ 整活 双模式）交互脚本
 * 由 prototype/landing-fun/index.html 移植；所有节点查询限定在 root 内，
 * 事件 / 定时器 / rAF / Observer 在 unmount 时统一清理。
 */

export interface LandingEnv {
  /** 当前是否整活（午夜黑金）模式，由 <html class="gala"> 标记 */
  isFun: () => boolean
  /** 切换模式：注入/移除午夜黑金样式表、切 html.gala、meta theme-color，可选持久化 */
  applyMode: (fun: boolean, persist: boolean) => void
}

export function initLanding(root: HTMLElement, env: LandingEnv): () => void {
  let dead = false
  const cleanups: Array<() => void> = []
  const $ = (s: string, c?: ParentNode): any => (c || root).querySelector(s)
  const $$ = (s: string, c?: ParentNode): any[] =>
    Array.prototype.slice.call((c || root).querySelectorAll(s))

  const timers: number[] = []
  const later = (fn: () => void, ms: number): number => {
    const id = window.setTimeout(() => { if (!dead) fn() }, ms)
    timers.push(id)
    return id
  }
  const every = (fn: () => void, ms: number): number => {
    const id = window.setInterval(() => { if (!dead) fn() }, ms)
    timers.push(id)
    return id
  }
  const on = (t: any, ev: string, fn: any, opt?: any) => {
    if (!t) return
    t.addEventListener(ev, fn, opt)
    cleanups.push(() => t.removeEventListener(ev, fn, opt))
  }

  /* ── 特效开关：系统减少动效 且 没点「开启全部特效」时才降级 ── */
  const FORCE = document.documentElement.classList.contains('force-fx')
  const SYS_RM = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const RM = SYS_RM && !FORCE
  if (RM) document.documentElement.classList.add('rm')
  cleanups.push(() => document.documentElement.classList.remove('rm'))
  const FINE = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches
  const isFun = () => env.isFun()

  /* ── toast ───────────────────────────── */
  const toastEl = $('#toast')
  let toastT = 0
  function toast(msg: string, ms?: number) {
    if (!toastEl) return
    toastEl.textContent = msg
    toastEl.classList.add('on')
    clearTimeout(toastT)
    toastT = later(() => { toastEl.classList.remove('on') }, ms || 2200)
  }

  /* ── 滚动出场 ─────────────────────────── */
  const io = new IntersectionObserver((es) => {
    es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target) } })
  }, { threshold: 0.12 })
  $$('.rv').forEach((el) => io.observe(el))
  cleanups.push(() => io.disconnect())

  /* ── 阅读进度条 ───────────────────────── */
  const readbar = $('#readbar')
  let ticking = false
  function onScroll() {
    if (ticking) return
    ticking = true
    requestAnimationFrame(() => {
      if (dead) return
      const h = document.documentElement.scrollHeight - window.innerHeight
      const p = h > 0 ? window.scrollY / h : 0
      if (readbar) readbar.style.transform = 'scaleX(' + Math.min(1, Math.max(0, p)) + ')'
      essUpdate()
      ticking = false
    })
  }
  on(window, 'scroll', onScroll, { passive: true })
  on(window, 'resize', onScroll)

  /* ── 自定义印章光标（NEW03）───────────── */
  const cursor = $('#cursor')
  let cx = -100, cy = -100, tx = -100, ty = -100, cursorShown = false
  if (FINE && cursor) {
    document.body.classList.add('has-cursor')
    cleanups.push(() => document.body.classList.remove('has-cursor'))
    on(window, 'pointermove', (e: PointerEvent) => {
      if (e.pointerType && e.pointerType !== 'mouse') return
      tx = e.clientX; ty = e.clientY
      if (!cursorShown) { cursorShown = true; cx = tx; cy = ty }
    })
    on(window, 'pointerdown', (e: PointerEvent) => {
      if (e.pointerType && e.pointerType !== 'mouse') return
      cursor.classList.add('on')
      spawnStamp(e.clientX, e.clientY)
    })
    on(window, 'pointerup', () => cursor.classList.remove('on'))
    ;(function loop() {
      if (dead) return
      cx += (tx - cx) * 0.24; cy += (ty - cy) * 0.24
      cursor.style.transform = 'translate3d(' + cx.toFixed(1) + 'px,' + cy.toFixed(1) + 'px,0)'
      requestAnimationFrame(loop)
    })()
  }
  const STAMP_CHARS = ['神', '阅', '过', '背', '✓', '神', '神', '阅']
  function spawnStamp(x: number, y: number) {
    if (RM) return
    const d = document.createElement('div')
    d.className = 'stampmark'
    d.textContent = STAMP_CHARS[(Math.random() * STAMP_CHARS.length) | 0]
    d.style.left = x + 'px'; d.style.top = y + 'px'
    d.style.setProperty('--rot', (Math.random() * 50 - 25).toFixed(0) + 'deg')
    const STAMP_COLS = isFun()
      ? ['#ff4a2e', '#ff4a2e', '#c9a25f', '#f0ebe0']
      : ['#ff4726', '#ff4726', '#14130f', '#ffe14a']
    d.style.color = STAMP_COLS[(Math.random() * STAMP_COLS.length) | 0]
    d.style.borderColor = 'currentColor'
    document.body.appendChild(d)
    later(() => d.remove(), 980)
  }

  /* ── 标题乱码解码（NEW07）─────────────── */
  const titleEl = $('#titleTxt')
  const TITLE = '神也背单词'
  const SCR = '神也背单词背单神也#%&@ABCDEFGH奇奇怪怪'
  let scrRaf = 0
  function scramble(el: any, finalText: string, dur: number) {
    if (RM || !el) { if (el) el.textContent = finalText; return }
    cancelAnimationFrame(scrRaf)
    const t0 = performance.now()
    ;(function step(now: number) {
      if (dead) return
      const p = Math.min(1, (now - t0) / dur)
      const reveal = Math.floor(p * finalText.length)
      let out = ''
      for (let i = 0; i < finalText.length; i++) {
        out += (i < reveal) ? finalText[i] : SCR[(Math.random() * SCR.length) | 0]
      }
      el.textContent = out
      if (p < 1) scrRaf = requestAnimationFrame(step); else el.textContent = finalText
    })(t0)
  }
  cleanups.push(() => cancelAnimationFrame(scrRaf))
  if (!RM) later(() => scramble(titleEl, TITLE, 700), 260)
  if (titleEl) on(titleEl, 'mouseenter', () => scramble(titleEl, TITLE, 460))

  /* ── 副标题打字机 ─────────────────────── */
  const typeSub = $('#typeSub')
  const SUB = typeSub ? typeSub.getAttribute('data-text') : ''
  if (typeSub) {
    if (RM) { typeSub.textContent = SUB }
    else {
      typeSub.textContent = ''
      later(() => {
        let i = 0
        const t = every(() => {
          i++; typeSub.textContent = SUB.slice(0, i)
          if (i >= SUB.length) clearInterval(t)
        }, 30)
      }, 900)
    }
  }

  /* ── Split-flap 翻牌器（NEW04）────────── */
  function buildFlap(el: any, n: number) {
    if (!el) return
    el.innerHTML = ''; el._cells = []
    for (let i = 0; i < n; i++) {
      const b = document.createElement('b'), s = document.createElement('span')
      s.textContent = ' '; b.appendChild(s); el.appendChild(b); el._cells.push(s)
    }
  }
  function setFlap(el: any, text: string, anim?: boolean) {
    const cells = (el && el._cells) || []
    for (let i = 0; i < cells.length; i++) {
      const ch = text[i] !== undefined ? text[i] : ' '
      const s = cells[i]
      if (s.textContent === ch) continue
      s.textContent = ch
      if (anim) { s.style.animation = 'none'; void s.offsetWidth; s.style.animation = 'flapFlip .14s var(--ease)' }
    }
  }
  function rollFlap(el: any, finalText: string, dur: number, pool: string, done?: () => void) {
    if (RM) { setFlap(el, finalText, false); if (done) done(); return }
    const n = (el && el._cells ? el._cells.length : 0)
    const t0 = performance.now()
    const timer = every(() => {
      const now = performance.now()
      if (now - t0 >= dur) {
        clearInterval(timer)
        setFlap(el, finalText, true); if (done) done(); return
      }
      let rnd = ''
      for (let i = 0; i < n; i++) rnd += pool[(Math.random() * pool.length) | 0]
      setFlap(el, rnd, true)
    }, 58)
  }
  const flapBooks = $('#flapBooks'), flapWords = $('#flapWords'), flapGroup = $('#flapGroup')
  buildFlap(flapBooks, 1); buildFlap(flapWords, 5); buildFlap(flapGroup, 4)
  if (RM) {
    setFlap(flapBooks, '5'); setFlap(flapWords, '6,766'); setFlap(flapGroup, '十词一组')
  } else {
    later(() => {
      rollFlap(flapBooks, '5', 720, '0123456789')
      rollFlap(flapWords, '6,766', 1150, '0123456789,')
      rollFlap(flapGroup, '十词一组', 960, '十词一组神也背单')
    }, 420)
  }

  /* ── 弹幕层（NEW02）────────────────────── */
  const dm = $('#dm'), frame = $('#frame')
  const DM_TEXTS = ['来了来了', '就这？', '背个单词至于吗', '神也背？', '这画风…', '已阅', 'abandon 警告', '别看了去背单词', '弹幕护体', '神也显灵', '这神有点东西', '点击就送十个词', '前方高能', '建议全文背诵', '看完就去背', '不背不是人']
  let dmOn = false, dmAnims: Animation[] = []
  function spawnDm() {
    if (!dm || dmOn) return
    dmOn = true
    const spawn = () => {
      if (!dmOn || dead) return
      if (dm.childElementCount < 16) {
        const s = document.createElement('span')
        s.textContent = DM_TEXTS[(Math.random() * DM_TEXTS.length) | 0]
        const top = 8 + Math.random() * 74
        s.style.top = top + '%'
        dm.appendChild(s)
        const dist = dm.clientWidth + 60 + s.offsetWidth
        const dur = 6500 + Math.random() * 6000
        const a = s.animate(
          [{ transform: 'translateX(0)' }, { transform: 'translateX(-' + dist + 'px)' }],
          { duration: dur, easing: 'linear' }
        )
        dmAnims.push(a)
        a.onfinish = () => { s.remove(); dmAnims.splice(dmAnims.indexOf(a), 1) }
      }
      later(spawn, 650 + Math.random() * 800)
    }
    spawn()
  }
  function stopDm() {
    dmOn = false
    dmAnims.forEach((a) => { try { a.cancel() } catch (e) { /* noop */ } })
    dmAnims = []
    if (dm) dm.innerHTML = ''
  }
  cleanups.push(stopDm)
  if (dm && frame && !RM) {
    const dmIO = new IntersectionObserver((es) => {
      es.forEach((e) => { if (e.isIntersecting) spawnDm(); else stopDm() })
    }, { threshold: 0.15 })
    dmIO.observe(frame)
    cleanups.push(() => dmIO.disconnect())
    on(frame, 'mouseenter', () => dmAnims.forEach((a) => { a.pause() }))
    on(frame, 'mouseleave', () => dmAnims.forEach((a) => { a.play() }))
  }
  /* 视频：有些浏览器拦自动播放，首次交互补播 */
  const vid = $('#heroVid')
  if (vid) {
    const tryPlay = () => { if (vid.paused) { const p = vid.play(); if (p && p.catch) p.catch(() => {}) } }
    on(vid, 'canplay', tryPlay, { once: true })
    on(window, 'pointerdown', tryPlay, { once: true })
  }

  /* ── 宣言：手绘圈注 + 打字机 ───────────── */
  const quoteText = '翻开书，现在就开始，让每一个词，走成通往神明的台阶。'
  const quoteType = $('#quoteType'), qCaret = $('#qCaret')
  let quoteDone = false
  function startQuote() {
    if (quoteDone || !quoteType) return
    quoteDone = true
    if (RM) { quoteType.textContent = quoteText; if (qCaret) qCaret.classList.add('off'); return }
    let i = 0
    const t = every(() => {
      i++; quoteType.textContent = quoteText.slice(0, i)
      if (i >= quoteText.length) { clearInterval(t); if (qCaret) qCaret.classList.add('off') }
    }, 36)
  }
  const bubble = $('#bubble')
  if (bubble) {
    const bIO = new IntersectionObserver((es) => {
      es.forEach((e) => { if (e.isIntersecting) { startQuote(); bIO.unobserve(e.target) } })
    }, { threshold: 0.35 })
    bIO.observe(bubble)
    cleanups.push(() => bIO.disconnect())
  }

  /* ── 三件小事：滚动驱动横向分镜（NEW05）── */
  const ess = $('#ess'), essTrack = $('#essTrack'), essDots = $$('#essDots i')
  function essUpdate() {
    if (!ess || !essTrack) return
    if (window.innerWidth <= 980) { essTrack.style.transform = ''; return }
    const r = ess.getBoundingClientRect()
    const total = ess.offsetHeight - window.innerHeight
    if (total <= 0) return
    const p = Math.min(1, Math.max(0, -r.top / total))
    const max = essTrack.scrollWidth - window.innerWidth
    essTrack.style.transform = 'translate3d(' + (-p * max).toFixed(1) + 'px,0,0)'
    const cur = Math.min(2, Math.round(p * 2))
    essDots.forEach((d, i) => { d.classList.toggle('on', i === cur) })
  }

  /* ── 五本书：3D 旋转圆环（NEW08）────────── */
  const BOOKS = [
    { name: '高考大纲', alias: '三年苦修', count: '3,678 词', diff: '难度 4', c: '#3f5a4b', seal: '修', no: '01' },
    { name: '专升本英语', alias: '凡人修仙传', count: '3,555 词', diff: '难度 5', c: '#2e4560', seal: '凡', no: '02' },
    { name: '四级大纲', alias: '四级渡劫', count: '4,424 词', diff: '难度 6', c: '#8a3a2b', seal: '劫', no: '03' },
    { name: '六级大纲', alias: '六级飞升', count: '5,518 词', diff: '难度 7', c: '#77552a', seal: '升', no: '04' },
    { name: '考研英一', alias: '考研证道', count: '5,492 词', diff: '难度 8', c: '#272831', seal: '道', no: '05' }
  ]
  const ringEl = $('#ring'), ringWrap = $('#ringWrap'), ringDots = $('#ringDots')
  const ringName = $('#ringName'), ringAlias = $('#ringAlias'), ringCount = $('#ringCount')
  let ringIdx = 0, ringTheta = 0, ringTarget = 0, ringDrag = false, ringStartX = 0, ringStartTheta = 0
  const ringCardEls: any[] = []
  let ringLastTouch = 0, ringInView = false
  BOOKS.forEach((b, i) => {
    if (!ringEl || !ringDots) return
    const d = document.createElement('div')
    d.className = 'rcard'
    d.style.setProperty('--i', String(i))
    d.style.setProperty('--c', b.c)
    d.innerHTML =
      '<div class="cover">' +
        '<div class="cv-top"><span>SHORTHAND · ' + b.no + '</span><span>' + b.count.replace(' 词', '') + ' WORDS</span></div>' +
        '<div><div class="cv-name">' + b.name + '</div><span class="cv-alias">' + b.alias + '</span></div>' +
        '<span class="cv-seal">' + b.seal + '</span>' +
        '<div class="cv-foot"><span>神也背单词</span><span>' + b.diff + '</span></div>' +
      '</div>' +
      '<div class="rback"><div><b>' + b.alias + '</b><span>' + b.count + ' · ' + b.diff + '</span></div></div>'
    ringEl.appendChild(d)
    ringCardEls.push(d)

    const dot = document.createElement('button')
    dot.type = 'button'
    dot.setAttribute('aria-label', '转到《' + b.name + '》')
    dot.addEventListener('click', () => ringGo(i))
    ringDots.appendChild(dot)
  })
  function ringPaintMeta() {
    const b = BOOKS[ringIdx]
    if (ringName) ringName.textContent = b.name
    if (ringAlias) ringAlias.textContent = b.alias
    if (ringCount) ringCount.textContent = b.count + ' · ' + b.diff
    ringCardEls.forEach((el, i) => { el.classList.toggle('on', i === ringIdx) })
    if (ringDots) $$('button', ringDots).forEach((d, i) => { d.classList.toggle('on', i === ringIdx) })
  }
  function ringGo(i: number) {
    ringIdx = ((i % BOOKS.length) + BOOKS.length) % BOOKS.length
    let t = -ringIdx * 72
    while (t - ringTheta > 180) t -= 360
    while (ringTheta - t > 180) t += 360
    ringTarget = t; ringLastTouch = performance.now()
    ringPaintMeta()
  }
  ringPaintMeta()
  ;(function ringLoop(now: number) {
    if (dead) return
    if (ringEl) {
      if (!ringDrag) {
        if (Math.abs(ringTarget - ringTheta) > 0.05) {
          ringTheta += (ringTarget - ringTheta) * 0.13
        } else {
          ringTheta = ringTarget
          if (ringInView && !RM && now - ringLastTouch > 5200) {
            ringLastTouch = now; ringGo(ringIdx + 1)
          }
        }
      }
      ringEl.style.transform = 'rotateY(' + ringTheta.toFixed(2) + 'deg)'
    }
    requestAnimationFrame(ringLoop)
  })(performance.now())
  if (ringWrap) {
    const ringIO = new IntersectionObserver((es) => {
      es.forEach((e) => { ringInView = e.isIntersecting })
    }, { threshold: 0.25 })
    ringIO.observe(ringWrap)
    cleanups.push(() => ringIO.disconnect())
    on(ringWrap, 'pointerdown', (e: PointerEvent) => {
      ringDrag = true; ringStartX = e.clientX; ringStartTheta = ringTheta
      ringWrap.classList.add('grabbing')
      try { ringWrap.setPointerCapture(e.pointerId) } catch (err) { /* noop */ }
    })
    on(ringWrap, 'pointermove', (e: PointerEvent) => {
      if (!ringDrag) return
      const dx = e.clientX - ringStartX
      ringTheta = ringStartTheta + dx * 0.3
    })
    const ringEnd = () => {
      if (!ringDrag) return
      ringDrag = false
      ringWrap.classList.remove('grabbing')
      const raw = -ringTheta / 72
      const near = ((Math.round(raw) % BOOKS.length) + BOOKS.length) % BOOKS.length
      ringGo(near)
    }
    on(ringWrap, 'pointerup', ringEnd)
    on(ringWrap, 'pointercancel', ringEnd)
    on(ringWrap, 'keydown', (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') { e.preventDefault(); ringGo(ringIdx - 1) }
      if (e.key === 'ArrowRight') { e.preventDefault(); ringGo(ringIdx + 1) }
    })
  }
  on($('#ringPrev'), 'click', () => ringGo(ringIdx - 1))
  on($('#ringNext'), 'click', () => ringGo(ringIdx + 1))

  /* ── 神谕选书：翻牌滚动 + 圆环转过去 ───── */
  const oracleFlap = $('#oracleFlap'), oracleBtn = $('#oracleBtn'), oracleSay = $('#oracleSay')
  buildFlap(oracleFlap, 5)
  setFlap(oracleFlap, '神谕选书 ')
  const ORACLE_POOL = '高考大纲专升本英语四级六级考研英一渡劫飞升证道神说背吧'
  let oracleBusy = false
  function pad5(s: string) { while (s.length < 5) s += ' '; return s.slice(0, 5) }
  on(oracleBtn, 'click', () => {
    if (oracleBusy) return
    oracleBusy = true
    oracleBtn.disabled = true; oracleBtn.style.opacity = '.55'
    oracleSay.textContent = '神正在翻牌…'
    const pick = (Math.random() * BOOKS.length) | 0
    rollFlap(oracleFlap, pad5(BOOKS[pick].name), 1500, ORACLE_POOL, () => {
      oracleBusy = false; oracleBtn.disabled = false; oracleBtn.style.opacity = ''
      oracleSay.innerHTML = '神说：今天背《<b>' + BOOKS[pick].name + '</b>》 · ' + BOOKS[pick].alias
      ringGo(pick)
      toast('神谕已送达：今天就背《' + BOOKS[pick].name + '》')
    })
  })

  /* ── 三件小事：喇叭 ───────────────────── */
  const spk3 = $('#spk3')
  on(spk3, 'click', () => {
    spk3.classList.remove('ping'); void spk3.offsetWidth; spk3.classList.add('ping')
    toast('喇叭在线上才响 · 这里先比划一下')
  })

  /* ── 05 翻开：5 秒试背（NEW09 惯性甩卡 + 3D 翻面）── */
  /* 真实词卡（暂不带例句：线上暂无例句数据，不放假数据） */
  const GAME_WORDS = [
    { w: 'abandon', pos: 'v.', uk: '/əˈbæn.dən/', mean: '放弃；抛弃；遗弃' },
    { w: 'ephemeral', pos: 'adj.', uk: '/ɪˈfem.ər.əl/', mean: '短暂的；转瞬即逝的' },
    { w: 'resilient', pos: 'adj.', uk: '/rɪˈzɪl.i.ənt/', mean: '有韧性的；能迅速恢复的' },
    { w: 'ambiguous', pos: 'adj.', uk: '/æmˈbɪɡ.ju.əs/', mean: '模棱两可的；含糊不清的' },
    { w: 'acquire', pos: 'v.', uk: '/əˈkwaɪər/', mean: '获得；学到' },
    { w: 'anticipate', pos: 'v.', uk: '/ænˈtɪs.ɪ.peɪt/', mean: '预料；预期' },
    { w: 'advocate', pos: 'v.', uk: '/ˈæd.və.keɪt/', mean: '提倡；拥护' },
    { w: 'analogy', pos: 'n.', uk: '/əˈnæl.ə.dʒi/', mean: '类比；类推' }
  ]
  const gDeck = $('#gDeck'), gStage = $('#gStage'), gEnd = $('#gEnd'), gEndTxt = $('#gEndTxt')
  const gLeft = $('#gLeft'), gKnown = $('#gKnown'), gSkip = $('#gSkip'), gTime = $('#gTime')
  const gState = { els: [] as any[], known: 0, skip: 0, t0: 0, t1: 0, busy: false, cur: null as any, dragging: false, sx: 0, sy: 0, dx: 0, dy: 0, moved: false }
  let gTimerRaf = 0
  cleanups.push(() => cancelAnimationFrame(gTimerRaf))

  function shuffle<T>(arr: T[]): T[] {
    const a = arr.slice()
    for (let i = a.length - 1; i > 0; i--) {
      const j = (Math.random() * (i + 1)) | 0
      const t = a[i]; a[i] = a[j]; a[j] = t
    }
    return a
  }
  function gBuildCard(w: typeof GAME_WORDS[number]) {
    const el = document.createElement('div')
    el.className = 'g-card'
    el.innerHTML =
      '<div class="g-inner">' +
        '<div class="g-face gf">' +
          '<span class="g-top">5 秒试背 · 真实词卡</span>' +
          '<b class="g-w">' + w.w + '</b>' +
          '<span class="g-pos">' + w.pos + ' ' + w.uk + '</span>' +
          '<em class="g-tip">点一下翻面看释义</em>' +
          '<div class="g-hintrow"><span>← 先过</span><span>标熟 →</span></div>' +
        '</div>' +
        '<div class="g-face gb">' +
          '<b class="g-mean">' + w.mean + '</b>' +
          '<em class="g-tip">右甩标熟 · 左甩先过 · 点一下翻回去</em>' +
        '</div>' +
      '</div>'
    return el
  }
  function gRestack() {
    if (!gLeft) return
    gState.els.forEach((el, i) => {
      el.style.zIndex = String(50 - i)
      if (i === 0) { el.style.transform = ''; el.style.opacity = '1' } else { el.style.transform = 'translateY(' + (i * 11) + 'px) scale(' + (1 - i * 0.045).toFixed(3) + ')'; el.style.opacity = '1' }
    })
    gState.cur = gState.els[0] || null
    gLeft.textContent = String(gState.els.length)
  }
  function gStartTimer() {
    if (gState.t0) return
    gState.t0 = performance.now()
    ;(function tick() {
      if (dead || !gState.t0 || gState.t1) return
      if (gTime) gTime.textContent = ((performance.now() - gState.t0) / 1000).toFixed(1)
      gTimerRaf = requestAnimationFrame(tick)
    })()
  }
  function gInit() {
    if (!gDeck || !gEnd) return
    cancelAnimationFrame(gTimerRaf)
    gDeck.innerHTML = ''; gEnd.classList.remove('on')
    gState.els = []; gState.known = 0; gState.skip = 0; gState.t0 = 0; gState.t1 = 0; gState.busy = false
    if (gKnown) gKnown.textContent = '0'
    if (gSkip) gSkip.textContent = '0'
    if (gTime) gTime.textContent = '0.0'
    shuffle(GAME_WORDS).slice(0, 5).forEach((w) => {
      const el = gBuildCard(w)
      gDeck.appendChild(el); gState.els.push(el)
    })
    gRestack()
  }
  function gFly(dir: string, fromDx: number) {
    const el = gState.cur
    if (!el || gState.busy) return
    gStartTimer()
    gState.busy = true
    const isKnow = dir === 'know'
    if (isKnow) gState.known++; else gState.skip++
    if (gKnown) gKnown.textContent = String(gState.known)
    if (gSkip) gSkip.textContent = String(gState.skip)
    const w = window.innerWidth + 320
    el.classList.add('fly')
    el.style.transform = 'translate(' + (isKnow ? w : -w) + 'px,' + ((fromDx || 0) * 0.08) + 'px) rotate(' + (isKnow ? 28 : -28) + 'deg)'
    el.style.opacity = '0'
    later(() => {
      el.remove()
      gState.els.shift()
      gState.busy = false
      gRestack()
      if (gState.els.length === 0) {
        gState.t1 = performance.now()
        const sec = ((gState.t1 - (gState.t0 || gState.t1)) / 1000).toFixed(1)
        if (gEndTxt) gEndTxt.textContent = '标熟 ' + gState.known + ' · 先过 ' + gState.skip + ' · 用时 ' + sec + ' 秒'
        if (gEnd) gEnd.classList.add('on')
      }
    }, 430)
  }
  function gToggleFlip() {
    const el = gState.cur
    if (!el || gState.busy) return
    gStartTimer()
    el.classList.toggle('flip')
  }
  on(gDeck, 'pointerdown', (e: PointerEvent) => {
    if (gState.busy || !gState.cur) return
    if (e.button && e.button !== 0) return
    gState.dragging = true; gState.moved = false
    gState.sx = e.clientX; gState.sy = e.clientY; gState.dx = 0; gState.dy = 0
    gState.cur.classList.add('dragging')
    try { gDeck.setPointerCapture(e.pointerId) } catch (err) { /* noop */ }
    gStartTimer()
  })
  on(gDeck, 'pointermove', (e: PointerEvent) => {
    if (!gState.dragging || !gState.cur) return
    gState.dx = e.clientX - gState.sx; gState.dy = e.clientY - gState.sy
    if (Math.abs(gState.dx) > 6 || Math.abs(gState.dy) > 6) gState.moved = true
    gState.cur.style.transform = 'translate(' + gState.dx + 'px,' + (gState.dy * 0.14) + 'px) rotate(' + (gState.dx * 0.055) + 'deg)'
  })
  function gPointerEnd() {
    if (!gState.dragging) return
    gState.dragging = false
    const el = gState.cur
    if (!el) return
    el.classList.remove('dragging')
    if (Math.abs(gState.dx) > 88) { gFly(gState.dx > 0 ? 'know' : 'skip', gState.dx); return }
    if (!gState.moved) { gToggleFlip(); el.style.transform = ''; return }
    /* 弹回去 */
    el.style.transform = 'translate(0,0) rotate(0deg)'
  }
  on(gDeck, 'pointerup', gPointerEnd)
  on(gDeck, 'pointercancel', gPointerEnd)
  on($('#gBtnKnow'), 'click', () => gFly('know', 0))
  on($('#gBtnSkip'), 'click', () => gFly('skip', 0))
  on($('#gBtnFlip'), 'click', gToggleFlip)
  on($('#gAgain'), 'click', gInit)
  gInit()

  /* ── 随机整活事件（NEW10）：每次进站只来一下 ── */
  function funEvent() {
    const pick = (Math.random() * 4) | 0
    if (pick === 0) {
      for (let i = 0; i < 12; i++) {
        later(() => {
          const s = document.createElement('span')
          s.className = 'abrain'; s.textContent = Math.random() < 0.7 ? 'abandon' : '神也背单词'
          s.style.left = (Math.random() * 88) + 'vw'
          s.style.setProperty('--rr', (Math.random() * 60 - 30).toFixed(0) + 'deg')
          s.style.animationDuration = (2 + Math.random() * 1.6) + 's'
          document.body.appendChild(s)
          const id = window.setTimeout(() => s.remove(), 4000)
          timers.push(id)
        }, i * 90)
      }
      toast('整活事件 · abandon 雨已降临')
    } else if (pick === 1) {
      document.body.classList.add('jolt')
      later(() => document.body.classList.remove('jolt'), 520)
      toast('整活事件 · 页面刚抖了一下')
    } else if (pick === 2) {
      document.body.classList.add('wobble')
      later(() => document.body.classList.remove('wobble'), 760)
      toast('整活事件 · 画框被风吹歪了')
    } else {
      if (dm && frame && !RM) {
        for (let k = 0; k < 10; k++) {
          later(() => {
            if (!dmOn || dm.childElementCount > 22) return
            const s = document.createElement('span')
            s.textContent = DM_TEXTS[(Math.random() * DM_TEXTS.length) | 0]
            s.style.top = (6 + Math.random() * 80) + '%'
            dm.appendChild(s)
            const dist = dm.clientWidth + 60 + s.offsetWidth
            const a = s.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-' + dist + 'px)' }], { duration: 4200 + Math.random() * 2600, easing: 'linear' })
            a.onfinish = () => { s.remove() }
          }, k * 120)
        }
      }
      toast('整活事件 · 弹幕突然变多了')
    }
  }
  if (!RM) {
    let fired = false
    try { fired = !!sessionStorage.getItem('fun-event') } catch (e) { /* ignore */ }
    if (!fired) {
      try { sessionStorage.setItem('fun-event', '1') } catch (e) { /* ignore */ }
      later(() => { if (isFun()) funEvent() }, 1900)
    }
  }

  /* ── 纸白 ⇄ 整活 开关：同一页原地切换（不跳转），并记住选择 ── */
  const sw = $('#funSwitch'), swBox = $('#swContainer')
  const swPaper = $('#swPaper'), swFun = $('#swFun')
  function applyMode(fun: boolean, persist: boolean) {
    env.applyMode(fun, persist)
    if (sw) sw.checked = fun
    if (swPaper) swPaper.classList.toggle('on', !fun)
    if (swFun) swFun.classList.toggle('on', fun)
  }
  applyMode(isFun(), false)
  function afterMode(fun: boolean) {
    toast(fun ? '已切到整活模式 · 午夜黑金' : '已切回纸白模式')
    if (fun) funEvent()
  }
  function setMode(fun: boolean) {
    if (RM) { applyMode(fun, true); afterMode(fun); return }
    const r = swBox.getBoundingClientRect()
    const w = document.createElement('div')
    w.className = 'mode-wipe'
    w.style.setProperty('--lx', (r.left + r.width / 2) + 'px')
    w.style.setProperty('--ly', (r.top + r.height / 2) + 'px')
    w.style.background = fun ? '#0a0a0d' : '#f6f1e4'
    document.body.appendChild(w)
    later(() => { applyMode(fun, true); w.remove(); afterMode(fun) }, 480)
  }
  on(sw, 'change', () => {
    if (swBox) { swBox.classList.remove('bump'); void swBox.offsetWidth; swBox.classList.add('bump') }
    setMode(sw.checked)
  })

  /* ── 「开启全部特效」提示条（同纸白卷 rm-bar 的行为）── */
  const fxBar = $('#fxBar'), fxForce = $('#fxForce')
  if (SYS_RM && !FORCE && fxBar) fxBar.classList.add('on')
  on(fxForce, 'click', () => {
    try {
      localStorage.setItem('fun-force-fx', '1')
      sessionStorage.removeItem('fun-event')
      sessionStorage.setItem('fx-flash', 'on')
    } catch (e) { /* ignore */ }
    location.reload()
  })
  try {
    const fxFlash = sessionStorage.getItem('fx-flash')
    if (fxFlash === 'on') {
      sessionStorage.removeItem('fx-flash')
      later(() => { toast('已开启全部特效：弹幕 · 乱码 · 盖章 · 翻牌 · 整活事件，全在跑') }, 700)
    }
  } catch (e) { /* ignore */ }

  /* 首屏先算一次横向分镜进度 */
  essUpdate()

  /* ── 清理 ─────────────────────────────── */
  return () => {
    dead = true
    timers.forEach((id) => { clearTimeout(id); clearInterval(id) })
    cleanups.forEach((f) => { try { f() } catch (e) { /* noop */ } })
    document.body.classList.remove('has-cursor', 'jolt', 'wobble')
    document.querySelectorAll('.stampmark, .abrain, .mode-wipe').forEach((n) => n.remove())
  }
}