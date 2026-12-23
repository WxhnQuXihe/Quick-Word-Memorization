<script setup lang="ts">
import { onUnmounted, watch } from 'vue'

const props = defineProps<{ open: boolean; title: string; wide?: boolean }>()
const emit = defineEmits<{ (e: 'close'): void }>()

watch(
  () => props.open,
  (open) => {
    document.body.style.overflow = open ? 'hidden' : ''
  }
)
onUnmounted(() => {
  if (props.open) document.body.style.overflow = ''
})
</script>

<template>
  <Teleport to="body">
    <div class="scrim" :class="{ on: open }" @click="emit('close')"></div>
    <div class="modal" :class="{ on: open, wide }" role="dialog" aria-modal="true">
      <div class="modal-head">
        <div>
          <h3>{{ title }}</h3>
          <div v-if="$slots.sub" class="sub"><slot name="sub" /></div>
        </div>
        <button class="modal-close" type="button" aria-label="关闭" @click="emit('close')">
          <svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18" /></svg>
        </button>
      </div>
      <slot />
    </div>
  </Teleport>
</template>
