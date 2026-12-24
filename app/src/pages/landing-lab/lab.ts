/* eslint-disable */
// @ts-nocheck
/* 神也背单词 · 官网落地页（纸白卷 = 原版 landing-lab）交互脚本
 * 由 prototype/landing-lab/index.html 移植；所有节点查询限定在 root 内，
 * 事件 / 定时器 / rAF / Observer 在 unmount 时统一清理。
 */

export interface LabEnv {
  /** 开关拨到「整活」：由外层 Landing.vue 做圆形擦除并切到 LandingFun */
  toFun: (e: Event) => void
  /** 通行码通过后进入后台 */
  toAdmin: () => void
}

export function initLab(root: HTMLElement, env: LabEnv): () => void {
  let dead = false
  const cleanups: Array<() => void> = []
  const htmlRoot = document.documentElement
  const $ = (s: string, c?: ParentNode): any => (c || root).querySelector(s)
  const $$ = (s: string, c?: ParentNode): any[] =>
    Array.prototype.slice.call((c || root).querySelectorAll(s))
  const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v)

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
  const rafs: number[] = []
  const raf = (fn: (t: number) => void): number => {
    const id = requestAnimationFrame((t) => { if (!dead) fn(t) })
    rafs.push(id)
    return id
  }
  const on = (t: any, ev: string, fn: any, opt?: any) => {
    if (!t) return
    t.addEventListener(ev, fn, opt)
    cleanups.push(() => t.removeEventListener(ev, fn, opt))
  }
  const observers: IntersectionObserver[] = []
  const observe = (io: IntersectionObserver) => { observers.push(io); return io }

  /* 动效始终开启：不再按系统「减少动态效果」降级（原 reduce / nativeReduce 变量已随教学壳移除） */
  const reduce = false
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches

  /* ── 主题色缓存（Canvas / 可变字重需要读 RGB 数值）── */
  let inkRGB = [30, 28, 24], redRGB = [168, 69, 50], paperRGB = [242, 236, 223]
  function readColors() {
    const cs = getComputedStyle(htmlRoot)
    const p = (n: string) => cs.getPropertyValue(n).trim().split(',').map(Number)
    inkRGB = p('--ink-rgb'); redRGB = p('--red-rgb'); paperRGB = p('--paper-rgb')
  }
  htmlRoot.dataset.theme = 'day'
  readColors()

  /* ── toast ── */
  const tEl = $('#toast')
  let tTm = 0
  function toast(msg: string) {
    if (!tEl) return
    tEl.textContent = msg; tEl.classList.add('on')
    clearTimeout(tTm)
    tTm = later(() => { tEl.classList.remove('on') }, 2200)
  }

  /* ══ 13 模式切换：纸白（本页）→ 整活（LandingFun），由外层做圆形擦除 ══ */
  const sw = $('#funSwitch'), swBox = $('#swContainer')
  on(sw, 'change', (e: Event) => {
    if (swBox) { swBox.classList.remove('bump'); void swBox.offsetWidth; swBox.classList.add('bump') }
    if (sw && sw.checked) env.toFun(e)
    else if (sw) sw.checked = false
  })

  /* ══ 12 阅读进度条 + 导航实底 + 滚动中枢 ══ */
  const nav = $('#nav'), readbar = $('#readbar')
  let lastP = -1
  let sy = window.scrollY || 0, navSolid = false
  const sections = { hero: true, quote: false, stack: false, vf: false, cf: true, dots: false }
  function readScroll() {
    sy = window.scrollY || document.documentElement.scrollTop || 0
    const s = sy > 50
    if (s !== navSolid) { navSolid = s; if (nav) nav.classList.toggle('solid', s) }
  }
  readScroll()

  function watch(sel: string, key: string) {
    const el = $(sel); if (!el || !('IntersectionObserver' in window)) return
    observe(new IntersectionObserver((es) => { es.forEach((e) => { sections[key] = e.isIntersecting }) }, { rootMargin: '12% 0px' }).observe(el))
  }
  watch('.hero', 'hero'); watch('#quote', 'quote'); watch('#stack', 'stack'); watch('#vf', 'vf'); watch('#cf', 'cf'); watch('#meaning', 'dots')

  /* ══ 16 滚动渐显 Scroll Reveal ══ */
  let revIO: IntersectionObserver | null = null
  function initReveal() {
    if (revIO) { revIO.disconnect(); revIO = null }
    if ('IntersectionObserver' in window && !reduce) {
      revIO = observe(new IntersectionObserver((es) => {
        es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); revIO!.unobserve(e.target) } })
      }, { threshold: 0.1, rootMargin: '0px 0px -5% 0px' }))
      $$('.rv').forEach((el) => { el.classList.remove('in'); revIO!.observe(el) })
    } else {
      $$('.rv').forEach((el) => el.classList.add('in'))
    }
  }
  initReveal()

  /* ══ 07 数字滚动 Count Up ══ */
  const nums = $$('.num[data-to]')
  function countUp() {
    if (reduce) return
    nums.forEach((el) => {
      const to = +el.dataset.to, comma = to >= 1000
      let t0 = 0
      const dur = 1500
      const fmt = (n: number) => (comma ? Math.round(n).toLocaleString('en-US') : String(Math.round(n)))
      el.textContent = fmt(0)
      function step(ts: number) {
        if (!t0) t0 = ts
        const p = Math.min(1, (ts - t0) / dur)
        const e = p === 1 ? 1 : 1 - Math.pow(2, -10 * p) /* easeOutExpo */
        el.textContent = fmt(to * e)
        if (p < 1) raf(step); else el.textContent = fmt(to)
      }
      raf(step)
    })
  }
  later(countUp, 550)

  /* ══ 02 模糊渐显 Blur Reveal：拆字 ══ */
  ;(() => {
    const title = $('#hero-title'); if (!title) return
    let idx = 0
    function walk(node: Node) {
      ;[].slice.call(node.childNodes).forEach((n: Node) => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment()
          ;[].slice.call(n.textContent || '').forEach((ch: string) => {
            if (!ch.trim()) { frag.appendChild(document.createTextNode(ch)); return }
            const s = document.createElement('span'); s.className = 'ch'; s.style.setProperty('--i', String(idx++)); s.textContent = ch; frag.appendChild(s)
          })
          n.parentNode!.replaceChild(frag, n)
        } else if (n.nodeType === 1 && !(n as Element).classList.contains('seal')) { walk(n) }
      })
    }
    $$('.ln', title).forEach(walk)
    title.setAttribute('aria-label', '神也背单词')
  })()

  /* ══ 04 逐字点亮 Scroll Text Reveal：拆字 ══ */
  const quote = $('#quote'), quoteChars: HTMLElement[] = []
  if (quote) {
    ;(function split(node: Node) {
      ;[].slice.call(node.childNodes).forEach((n: Node) => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment()
          ;[].slice.call(n.textContent || '').forEach((ch: string) => {
            if (/\s/.test(ch)) { frag.appendChild(document.createTextNode(ch)); return }
            const s = document.createElement('span'); s.className = 'rw'; s.textContent = ch; frag.appendChild(s); quoteChars.push(s)
          })
          n.parentNode!.replaceChild(frag, n)
        } else if (n.nodeType === 1) { split(n) }
      })
    })(quote)
  }
  if (reduce) quoteChars.forEach((c) => { c.style.opacity = '1' })
  function updateQuote() {
    if (!sections.quote) return
    const vh = innerHeight, start = vh * 0.86, end = vh * 0.36
    const tops = quoteChars.map((c) => c.getBoundingClientRect().top) /* 先读 */
    for (let i = 0; i < quoteChars.length; i++) { /* 再写 */
      const p = clamp((start - tops[i]) / (start - end), 0, 1)
      quoteChars[i].style.opacity = (0.14 + 0.86 * p).toFixed(3)
    }
  }

  /* ══ 03 手绘圈注 Rough Notation（自绘 SVG 路径）══ */
  const rnNS = 'http://www.w3.org/2000/svg'
  const rnObs = ('IntersectionObserver' in window) ? observe(new IntersectionObserver((es) => {
    es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); const p = e.target.querySelector('path'); if (p) p.style.strokeDashoffset = '0'; rnObs!.unobserve(e.target) } })
  }, { threshold: 0.6 })) : null
  function smoothPath(pts: number[][]) {
    let d = 'M' + pts[0][0].toFixed(1) + ' ' + pts[0][1].toFixed(1)
    for (let i = 1; i < pts.length - 1; i++) {
      const mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2
      d += ' Q ' + pts[i][0].toFixed(1) + ' ' + pts[i][1].toFixed(1) + ' ' + mx.toFixed(1) + ' ' + my.toFixed(1)
    }
    const l = pts[pts.length - 1]; d += ' L ' + l[0].toFixed(1) + ' ' + l[1].toFixed(1)
    return d
  }
  function rough(host: any, type: string) {
    if (!host) return
    const old = host.querySelector('.rn-svg'); if (old) old.remove()
    const w = host.offsetWidth, h = host.offsetHeight, pad = 10
    let d = ''
    if (type === 'circle') {
      const cx = w / 2 + pad, cy = h / 2 + pad, rx = w / 2 + pad * 0.62, ry = h / 2 + pad * 0.7, pts: number[][] = [], N = 30
      for (let i = 0; i <= N; i++) {
        const a = -0.45 + i / N * Math.PI * 2 * 1.07
        const j = 1 + Math.sin(i * 1.9) * 0.028 + Math.cos(i * 2.7) * 0.02
        pts.push([cx + Math.cos(a) * rx * j, cy + Math.sin(a) * ry * j])
      }
      d = smoothPath(pts)
    } else {
      const y = h + pad + 2, pts2: number[][] = [], M = 10
      for (let k = 0; k <= M; k++) { pts2.push([pad * 0.2 + (w + pad) * k / M, y + Math.sin(k * 1.7) * 2 + ((k % 2) ? 1.4 : -1.2)]) }
      d = 'M' + pts2.map((p) => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' L ')
    }
    const svg = document.createElementNS(rnNS, 'svg')
    svg.setAttribute('class', 'rn-svg'); svg.setAttribute('aria-hidden', 'true')
    svg.style.cssText = 'left:' + (-pad) + 'px;top:' + (-pad) + 'px;width:' + (w + pad * 2) + 'px;height:' + (h + pad * 2) + 'px'
    svg.setAttribute('viewBox', '0 0 ' + (w + pad * 2) + ' ' + (h + pad * 2))
    const path = document.createElementNS(rnNS, 'path')
    path.setAttribute('d', d); path.setAttribute('fill', 'none')
    path.setAttribute('stroke', 'rgb(' + redRGB.join(',') + ')')
    path.setAttribute('stroke-width', type === 'circle' ? '3' : '3.4')
    path.setAttribute('stroke-linecap', 'round'); path.setAttribute('stroke-linejoin', 'round')
    svg.appendChild(path); host.appendChild(svg)
    const len = (path as any).getTotalLength()
    path.style.strokeDasharray = String(len); path.style.strokeDashoffset = String(len)
    path.style.transition = 'stroke-dashoffset ' + (type === 'circle' ? '1.15s' : '0.9s') + ' cubic-bezier(.2,.8,.2,1) .25s'
    if (reduce || !rnObs) { path.style.strokeDashoffset = '0'; return }
    rnObs.observe(svg)
  }
  function buildRough() {
    rough($('#rn-underline'), 'underline')
    rough($('#rn-circle'), 'circle')
  }
  raf(() => raf(() => { if (!dead) buildRough() }))

  /* ══ 05 可变字重 Variable Font ══ */
  const vf = $('#vf'), vfChars: HTMLElement[] = []
  let vfRects: Array<{ x: number; y: number }> = []
  const vfMouse = { x: -9999, y: -9999 }
  let vfLastMove = -1e9
  if (vf) {
    const vfText = vf.textContent || ''; vf.textContent = ''
    ;[].slice.call(vfText).forEach((ch: string) => {
      const s = document.createElement('span'); s.className = 'vf-ch'; s.textContent = ch; vf.appendChild(s); vfChars.push(s)
    })
  }
  function measureVf() {
    if (!vf) return
    vfRects = vfChars.map((c) => { const r = c.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 } })
  }
  function vfDraw(t: number) {
    if (!vf || !sections.vf || reduce || !vfRects.length) return
    const idle = (t - vfLastMove) > 2000
    for (let i = 0; i < vfChars.length; i++) {
      let f: number
      if (idle) {
        f = 0.5 + 0.5 * Math.sin(t * 0.0024 - i * 0.62); f = f * f /* 字重波浪 */
      } else {
        const vr = vfChars[i].getBoundingClientRect()
        const d = Math.hypot(vfMouse.x - (vr.left + vr.width / 2), vfMouse.y - (vr.top + vr.height / 2))
        f = clamp(1 - d / 240, 0, 1); f = f * f * (3 - 2 * f) /* smoothstep */
      }
      const w = Math.round(200 + 700 * f)
      const s = vfChars[i].style
      s.fontWeight = String(w)
      s.transform = 'translateY(' + (-12 * f).toFixed(1) + 'px) scale(' + (1 + 0.14 * f).toFixed(3) + ')'
      s.color = 'rgb(' + Math.round(inkRGB[0] + (redRGB[0] - inkRGB[0]) * f) + ',' + Math.round(inkRGB[1] + (redRGB[1] - inkRGB[1]) * f) + ',' + Math.round(inkRGB[2] + (redRGB[2] - inkRGB[2]) * f) + ')'
    }
  }

  /* ══ 06 点阵光场 Interactive Dot Grid（Canvas）══ */
  const cvs = $('#dots'), ctx = cvs ? cvs.getContext('2d') : null
  let DW = 0, DH = 0, dots: Array<{ x: number; y: number; ox: number; oy: number; r: number }> = []
  const dMouse = { x: -9999, y: -9999 }
  function buildDots() {
    if (!cvs || !ctx) return
    const r = cvs.getBoundingClientRect(); if (!r.width || !r.height) return
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    DW = r.width; DH = r.height
    cvs.width = Math.round(DW * dpr); cvs.height = Math.round(DH * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    dots = []
    const gap = 26, margin = 14
    for (let y = margin; y < DH; y += gap) {
      for (let x = margin; x < DW; x += gap) { dots.push({ x, y, ox: 0, oy: 0, r: 1.55 }) }
    }
  }
  function dotsDraw() {
    if (!ctx || !sections.dots || reduce || !DW) return
    ctx.clearRect(0, 0, DW, DH)
    const R = 130, ink = inkRGB, red = redRGB
    for (let i = 0; i < dots.length; i++) {
      const d = dots[i], dx = d.x - dMouse.x, dy = d.y - dMouse.y, dist = Math.hypot(dx, dy)
      let tx = 0, ty = 0, tf = 0
      if (dist < R && dist > 0.01) { const f = 1 - dist / R; const p = f * f * 17; tx = dx / dist * p; ty = dy / dist * p; tf = f }
      d.ox += (tx - d.ox) * 0.16; d.oy += (ty - d.oy) * 0.16
      const rr = d.r + 1.3 * tf
      if (d.ox * d.ox + d.oy * d.oy > 0.004 || tf > 0.02) {
        ctx.beginPath(); ctx.arc(d.x + d.ox, d.y + d.oy, rr, 0, 6.2832)
        ctx.fillStyle = 'rgba(' + Math.round(ink[0] + (red[0] - ink[0]) * tf) + ',' + Math.round(ink[1] + (red[1] - ink[1]) * tf) + ',' + Math.round(ink[2] + (red[2] - ink[2]) * tf) + ',' + (0.17 + 0.55 * tf).toFixed(3) + ')'
        ctx.fill()
      } else {
        ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, 6.2832)
        ctx.fillStyle = 'rgba(' + ink[0] + ',' + ink[1] + ',' + ink[2] + ',0.17)'; ctx.fill()
      }
    }
  }
  const sec1 = $('#meaning')
  on(sec1, 'pointermove', (e: PointerEvent) => {
    if (!cvs) return
    const r = cvs.getBoundingClientRect(); dMouse.x = e.clientX - r.left; dMouse.y = e.clientY - r.top
  })
  on(sec1, 'pointerleave', () => { dMouse.x = -9999; dMouse.y = -9999 })

  /* ══ 01 视差滚动 Parallax ══ */
  const pEls = $$('[data-depth]').map((el) => ({ el, d: parseFloat(el.dataset.depth) || 0, base: el.dataset.base || '' }))
  const pm = { x: 0, y: 0 }
  on(window, 'pointermove', (e: PointerEvent) => {
    if (!finePointer || reduce) return
    pm.x = (e.clientX / innerWidth - 0.5); pm.y = (e.clientY / innerHeight - 0.5)
    if (sections.vf) { vfMouse.x = e.clientX; vfMouse.y = e.clientY; vfLastMove = performance.now() }
  }, { passive: true })
  function doParallax() {
    if (!sections.hero || reduce) return
    for (let i = 0; i < pEls.length; i++) {
      const p = pEls[i]
      const x = pm.x * p.d * 72
      const y = -sy * p.d + pm.y * p.d * 48
      p.el.style.transform = 'translate3d(' + x.toFixed(2) + 'px,' + y.toFixed(2) + 'px,0) ' + (p.base || '')
    }
  }

  /* ══ 08 磁吸按钮 Magnetic ══ */
  const mags = $$('[data-magnetic]')
  on(window, 'pointermove', (e: PointerEvent) => {
    if (!finePointer || reduce) return
    mags.forEach((btn) => {
      const r = btn.getBoundingClientRect()
      if (r.bottom < 0 || r.top > innerHeight) return
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2, dx = e.clientX - cx, dy = e.clientY - cy
      const dist = Math.hypot(dx, dy), half = Math.min(r.width, r.height) / 2
      const k = clamp(1 - Math.max(0, dist - half) / 90, 0, 1)
      if (k > 0) {
        const tx = dx * 0.42 * k, ty = dy * 0.42 * k
        btn.style.transform = 'translate(' + tx.toFixed(1) + 'px,' + ty.toFixed(1) + 'px)'
        const a = btn.querySelector('.a'); if (a) a.style.transform = 'translate(' + (tx * 0.55).toFixed(1) + 'px,' + (ty * 0.55).toFixed(1) + 'px)'
      } else if (btn.style.transform) {
        btn.style.transform = ''; const a2 = btn.querySelector('.a'); if (a2) a2.style.transform = ''
      }
    })
  }, { passive: true })

  /* ══ 09 滚动卡片堆叠 Scroll Stack ══ */
  const stackCards = $$('#stack .stack-card')
  function updateStack() {
    if (!sections.stack || reduce) return
    for (let i = 0; i < stackCards.length - 1; i++) {
      const cur = stackCards[i].getBoundingClientRect(), next = stackCards[i + 1].getBoundingClientRect()
      const span = cur.height + 52
      const p = clamp((cur.bottom - next.top) / span, 0, 1)
      stackCards[i].style.transform = 'scale(' + (1 - 0.06 * p).toFixed(4) + ')'
      stackCards[i].style.filter = 'brightness(' + (1 - 0.22 * p).toFixed(3) + ')'
    }
    const last = stackCards[stackCards.length - 1]
    if (last) { last.style.transform = ''; last.style.filter = '' }
  }

  /* ══ 10 3D 封面流 Coverflow ══ */
  const cfStage = $('#cf-stage'), cfCards = $$('.cf-card', cfStage), cfDots = $('#cf-dots')
  let cfCur = 0, cfTimer = 0, cfHover = false, cfDrag: number | null = null, cfMoved = false, cfVisible = true
  cfCards.forEach((c, i) => {
    c.style.setProperty('--c', c.dataset.c || '#3f5a4b')
    const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', '第 ' + (i + 1) + ' 本：' + c.dataset.name)
    on(b, 'click', () => { goCf(i) }); if (cfDots) cfDots.appendChild(b)
  })
  function layoutCf() {
    const n = cfCards.length; if (!n) return
    cfCards.forEach((card, i) => {
      let o = i - cfCur
      if (o > n / 2) o -= n; if (o < -n / 2) o += n
      const ao = Math.abs(o); let tx = 0, tz = 0, ry = 0, sc = 1, op = 1
      const zi = 10 - ao
      const vw = innerWidth, nar = vw <= 620, mid = vw <= 1024
      if (ao === 0) { tx = 0; tz = 110; ry = 0; sc = 1.06; op = 1 }
      else if (ao === 1) { tx = o * (nar ? 132 : (mid ? 178 : 210)); tz = nar ? -40 : -30; ry = o * (nar ? -38 : (mid ? -42 : -46)); sc = nar ? 0.9 : 0.95; op = nar ? 0.84 : 0.9 }
      else if (ao === 2) { if (nar) { tx = o * 238; tz = -220; ry = o * -48; sc = 0.8; op = 0 } else { tx = o * (mid ? 292 : 345); tz = -150; ry = o * -56; sc = 0.86; op = 0.62 } }
      else { tx = o * (nar ? 330 : 470); tz = -260; ry = o * -60; sc = 0.8; op = 0 }
      card.style.transform = 'translate(-50%,-50%) translateX(' + tx + 'px) translateZ(' + tz + 'px) rotateY(' + ry + 'deg) scale(' + sc + ')'
      card.style.opacity = String(op); card.style.zIndex = String(zi); card.style.pointerEvents = (op === 0 || ao > 2) ? 'none' : 'auto'
      card.setAttribute('aria-hidden', ao === 0 ? 'false' : 'true')
    })
    const d = cfCards[cfCur].dataset
    const nameEl = $('#cf-name'), aliasEl = $('#cf-alias'), countEl = $('#cf-count')
    if (nameEl) nameEl.textContent = d.name; if (aliasEl) aliasEl.textContent = d.alias
    if (countEl) countEl.textContent = d.count + ' · ' + d.diff
    $$('button', cfDots).forEach((b, i) => { b.classList.toggle('on', i === cfCur) })
  }
  function goCf(i: number) { cfCur = (i + cfCards.length) % cfCards.length; layoutCf(); resetCfTimer() }
  function stepCf(dir: number) { goCf(cfCur + dir) }
  function resetCfTimer() {
    clearInterval(cfTimer)
    if (reduce) return
    cfTimer = every(() => { if (!cfHover && cfVisible && !document.hidden && cfDrag === null) goCf(cfCur + 1) }, 2800)
  }
  on($('#cf-prev'), 'click', () => { stepCf(-1) })
  on($('#cf-next'), 'click', () => { stepCf(1) })
  on($('#cf'), 'pointerenter', () => { cfHover = true })
  on($('#cf'), 'pointerleave', () => { cfHover = false })
  on(cfStage, 'keydown', (e: KeyboardEvent) => { if (e.key === 'ArrowLeft') { e.preventDefault(); stepCf(-1) } if (e.key === 'ArrowRight') { e.preventDefault(); stepCf(1) } })
  on(cfStage, 'pointerdown', (e: PointerEvent) => { cfDrag = e.clientX; cfMoved = false; if (cfStage) cfStage.classList.add('grabbing'); try { cfStage.setPointerCapture(e.pointerId) } catch (err) { /* noop */ } })
  on(cfStage, 'pointermove', (e: PointerEvent) => { if (cfDrag !== null && Math.abs(e.clientX - cfDrag) > 8) cfMoved = true })
  function endDrag(e: PointerEvent) {
    if (cfDrag === null) return
    const dx = e.clientX - cfDrag; cfDrag = null; if (cfStage) cfStage.classList.remove('grabbing')
    if (Math.abs(dx) > 45) { stepCf(dx < 0 ? 1 : -1) }
  }
  on(cfStage, 'pointerup', endDrag)
  on(cfStage, 'pointercancel', () => { cfDrag = null; if (cfStage) cfStage.classList.remove('grabbing') })
  cfCards.forEach((card, i) => {
    on(card, 'click', () => { if (cfMoved) { cfMoved = false; return } if (i !== cfCur) goCf(i) })
  })
  if ('IntersectionObserver' in window) {
    observe(new IntersectionObserver((es) => { es.forEach((e) => { cfVisible = e.isIntersecting }) }, { rootMargin: '10% 0px' }).observe($('#cf')))
  }
  layoutCf(); resetCfTimer()

  /* ══ 11 三维倾斜全息卡 3D Tilt ══ */
  const tilt = $('#tilt'), tiltCard = $('#tilt-card')
  let tiltDown = false
  const wcHint = $('.wc-hint')
  if (wcHint && !finePointer) wcHint.textContent = '手指在卡片上滑动即可倾斜 · 点「标熟」盖个章，换下一个词'
  function tiltReset() {
    tiltDown = false
    if (tilt) tilt.classList.remove('tilting')
    if (tiltCard) { tiltCard.style.transform = ''; tiltCard.style.setProperty('--gx', '50%'); tiltCard.style.setProperty('--gy', '50%') }
  }
  on(tilt, 'pointerdown', (e: PointerEvent) => { if (e.pointerType === 'touch') tiltDown = true }, { passive: true })
  on(tilt, 'pointermove', (e: PointerEvent) => {
    if (reduce || !tiltCard || !tilt) return
    if (e.pointerType === 'touch' && !tiltDown) return
    const r = tilt.getBoundingClientRect()
    const nx = clamp((e.clientX - r.left) / r.width, 0, 1), ny = clamp((e.clientY - r.top) / r.height, 0, 1)
    const k = e.pointerType === 'touch' ? 0.62 : 1
    const rx = (0.5 - ny) * 16 * k, ry = (nx - 0.5) * 20 * k
    tilt.classList.add('tilting')
    tiltCard.style.transform = 'rotateX(' + rx.toFixed(2) + 'deg) rotateY(' + ry.toFixed(2) + 'deg)'
    tiltCard.style.setProperty('--gx', (nx * 100).toFixed(1) + '%')
    tiltCard.style.setProperty('--gy', (ny * 100).toFixed(1) + '%')
  })
  on(tilt, 'pointerleave', tiltReset)
  on(tilt, 'pointerup', tiltReset)
  on(tilt, 'pointercancel', tiltReset)

  /* ══ 词卡内容：翻转成下一个词 + 盖章 ══ */
  const WORDS = [
    { w: 'abandon', pos: 'v.', uk: '/əˈbæn.dən/', us: '/əˈbændən/', mean: '放弃；抛弃；遗弃' },
    { w: 'ephemeral', pos: 'adj.', uk: '/ɪˈfem.ər.əl/', us: '/ɪˈfem.ɚ.əl/', mean: '短暂的；转瞬即逝的' },
    { w: 'resilient', pos: 'adj.', uk: '/rɪˈzɪl.i.ənt/', us: '/rɪˈzɪl.jənt/', mean: '有韧性的；能迅速恢复的' }
  ]
  let wi = 0
  const starred: Record<string, boolean> = {}
  const el = {
    idx: $('#wc-idx'), word: $('#wc-word'), pos: $('#wc-pos'), uk: $('#wc-uk'), us: $('#wc-us'), mean: $('#wc-mean'),
    dots: $('#wc-dots'), star: $('#mk-star'), starTxt: $('#star-txt'), stamp: $('#stamp-hit'), say: $('#wc-say')
  }
  function paint() {
    const d = WORDS[wi]
    if (el.idx) el.idx.textContent = 'HIGH SCHOOL CORE · 00' + (wi + 1)
    if (el.word) el.word.textContent = d.w; if (el.pos) el.pos.textContent = d.pos; if (el.uk) el.uk.textContent = d.uk; if (el.us) el.us.textContent = d.us
    if (el.mean) el.mean.textContent = d.mean
    if (el.dots) el.dots.textContent = '0' + (wi + 1) + ' / 0' + WORDS.length
    const on = !!starred[d.w]
    if (el.star) el.star.classList.toggle('on', on)
    if (el.starTxt) el.starTxt.textContent = on ? '已收藏' : '收藏'
  }
  function nextWord() { wi = (wi + 1) % WORDS.length; paint() }
  function stamp(ch: string) {
    if (!el.stamp) return
    el.stamp.textContent = ch; el.stamp.classList.remove('go'); void el.stamp.offsetWidth; el.stamp.classList.add('go')
  }
  on($('#mk-know'), 'click', () => { stamp('熟'); later(nextWord, 360) })
  on($('#mk-skip'), 'click', () => { stamp('过'); later(nextWord, 360) })
  on(el.star, 'click', () => {
    const d = WORDS[wi]; starred[d.w] = !starred[d.w]; paint()
    toast(starred[d.w] ? '已收进私人词书 · ' + d.w : '已取消收藏 · ' + d.w)
  })
  on(el.say, 'click', (e: Event) => {
    e.stopPropagation(); const d = WORDS[wi]
    if ('speechSynthesis' in window) { try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(d.w); u.lang = 'en-GB'; u.rate = 0.9; speechSynthesis.speak(u) } catch (err) { /* noop */ } }
    toast('朗读 · ' + d.w + '（预览用浏览器语音代替音频）')
  })
  paint()

  /* ══ 14 3D 书页翻开 ══ */
  const book = $('#book-card')
  function flip() { if (book) book.classList.toggle('open') }
  on(book, 'click', (e: MouseEvent) => { if ((e.target as Element).closest('a')) return; flip() })
  on(book, 'keydown', (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip() } })

  /* ══ 通行码 ══ */
  const gate = $('#gate'), gInput = $('#gate-input'), gErr = $('#gate-err')
  function openGate() {
    if (!gate) return
    gate.classList.add('on'); if (gErr) gErr.textContent = ''; if (gInput) gInput.value = ''
    later(() => { if (gInput) gInput.focus() }, 60)
  }
  function closeGate() { if (gate) gate.classList.remove('on') }
  on($('#open-gate'), 'click', openGate)
  on($('#gate-cancel'), 'click', closeGate)
  on(gate, 'click', (e: MouseEvent) => { if (e.target === gate) closeGate() })
  on($('#gate-form'), 'submit', (e: Event) => {
    e.preventDefault()
    if (!gInput || gInput.value.trim() !== 'bgnk') { if (gErr) gErr.textContent = '通行码不对'; if (gInput) gInput.select(); return }
    closeGate(); env.toAdmin()
  })
  on(document, 'keydown', (e: KeyboardEvent) => {
    if (e.key === 'Escape') closeGate()
  })

  /* ══ 统一 rAF 循环：滚动相关 + 常驻系统 ══ */
  function frame(t: number) {
    readScroll()
    const max = document.documentElement.scrollHeight - innerHeight
    const p = max > 0 ? clamp(sy / max, 0, 1) : 0
    if (Math.abs(p - lastP) > 0.0005 && readbar) { readbar.style.transform = 'scaleX(' + p.toFixed(4) + ')'; lastP = p }
    doParallax()
    updateQuote()
    updateStack()
    dotsDraw()
    vfDraw(t)
    raf(frame)
  }
  raf(frame)

  /* 尺寸变化：重算依赖布局的系统 */
  let rz = 0
  on(window, 'resize', () => {
    clearTimeout(rz)
    rz = later(() => { buildDots(); measureVf(); buildRough(); layoutCf() }, 160)
  })
  measureVf()
  buildDots()

  /* ── 清理 ─────────────────────────────── */
  return () => {
    dead = true
    timers.forEach((id) => { clearTimeout(id); clearInterval(id) })
    rafs.forEach((id) => cancelAnimationFrame(id))
    observers.forEach((o) => { try { o.disconnect() } catch (e) { /* noop */ } })
    cleanups.forEach((f) => { try { f() } catch (e) { /* noop */ } })
    try { speechSynthesis.cancel() } catch (e) { /* noop */ }
  }
}