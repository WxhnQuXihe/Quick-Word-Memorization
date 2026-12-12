import { readonly, ref } from 'vue'

export type Theme = 'light' | 'dark'

const STORAGE_KEY = 'shorthand-theme'
const theme = ref<Theme>('light')

function apply(next: Theme, persist: boolean) {
  theme.value = next
  const root = document.documentElement
  root.dataset.theme = next
  root.style.colorScheme = next
  if (persist) {
    try {
      localStorage.setItem(STORAGE_KEY, next)
    } catch {
      /* private mode */
    }
  }
}

export function initTheme() {
  let saved: Theme | null = null
  try {
    const value = localStorage.getItem(STORAGE_KEY)
    if (value === 'light' || value === 'dark') saved = value
  } catch {
    /* ignore */
  }
  apply(saved ?? 'light', false)
}

export function useTheme() {
  function setTheme(next: Theme) {
    apply(next, true)
  }
  function toggleTheme() {
    apply(theme.value === 'light' ? 'dark' : 'light', true)
  }
  return { theme: readonly(theme), setTheme, toggleTheme }
}
