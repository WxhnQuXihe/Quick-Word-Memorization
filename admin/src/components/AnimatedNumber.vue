<script setup lang="ts">
import { onBeforeUnmount, ref, watch } from 'vue'

const props = withDefaults(defineProps<{ value?: number | null; duration?: number; delay?: number }>(), {
  value: 0,
  duration: 900,
  delay: 0
})

const shown = ref(0)
let raf = 0
let timer = 0
let from = 0
let to = 0
let t0 = 0

const reduce = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

function tick(now: number) {
  const p = Math.min(1, (now - t0) / props.duration)
  const e = p >= 1 ? 1 : 1 - Math.pow(2, -10 * p)
  shown.value = Math.round(from + (to - from) * e)
  if (p < 1) raf = requestAnimationFrame(tick)
}

function run(v: number) {
  cancelAnimationFrame(raf)
  if (reduce) {
    shown.value = v
    return
  }
  from = shown.value
  to = v
  t0 = performance.now()
  raf = requestAnimationFrame(tick)
}

watch(
  () => props.value,
  (v) => {
    window.clearTimeout(timer)
    timer = window.setTimeout(() => run(Number(v) || 0), props.delay)
  },
  { immediate: true }
)

onBeforeUnmount(() => {
  cancelAnimationFrame(raf)
  window.clearTimeout(timer)
})
</script>

<template>{{ shown.toLocaleString() }}</template>