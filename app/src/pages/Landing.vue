<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import DesktopLanding from './DesktopLanding.vue'
import MobileLanding from './MobileLanding.vue'

const query = window.matchMedia('(max-width: 760px)')
const isMobile = ref(query.matches)

function syncLayout(event: MediaQueryListEvent) {
  isMobile.value = event.matches
}

onMounted(() => query.addEventListener('change', syncLayout))
onBeforeUnmount(() => query.removeEventListener('change', syncLayout))
</script>

<template>
  <MobileLanding v-if="isMobile" />
  <DesktopLanding v-else />
</template>
