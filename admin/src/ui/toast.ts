let timer: ReturnType<typeof setTimeout> | undefined

export function toast(message: string) {
  let el = document.getElementById('glass-toast') as HTMLElement | null
  if (!el) {
    el = document.createElement('div')
    el.id = 'glass-toast'
    el.className = 'toast'
    el.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg><span></span>'
    document.body.appendChild(el)
  }
  const span = el.querySelector('span')
  if (span) span.textContent = message
  el.classList.add('on')
  if (timer) clearTimeout(timer)
  timer = setTimeout(() => el?.classList.remove('on'), 2400)
}
