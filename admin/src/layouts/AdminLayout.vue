<script setup lang="ts">
import { computed, onMounted, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { LayoutDashboard, LibraryBig, FileText, Upload, Users, MessageSquare, Megaphone, Settings } from 'lucide-vue-next'
import { useAuthStore } from '../stores/auth'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()

const menus = [
  { name: 'dashboard', label: '总览', path: '/', icon: LayoutDashboard },
  { name: 'wordbooks', label: '词书', path: '/wordbooks', icon: LibraryBig },
  { name: 'words', label: '词条', path: '/words', icon: FileText },
  { name: 'imports', label: '导入', path: '/imports', icon: Upload },
  { name: 'users', label: '用户', path: '/users', icon: Users },
  { name: 'feedback', label: '反馈', path: '/feedback', icon: MessageSquare, dot: true },
  { name: 'announcements', label: '公告', path: '/announcements', icon: Megaphone },
  { name: 'system', label: '系统', path: '/system', icon: Settings }
]

const title = computed(() => (route.meta.title as string) || '总览')
const titleEn = computed(() => (route.meta.en as string) || 'Overview')
const crumb = computed(() => (route.meta.crumb as string) || 'OVERVIEW')
const initial = computed(() => (auth.name || '管').replace(/^@/, '').slice(0, 1))

function logout() {
  auth.logout()
  router.push('/login')
}

function onPointerMove(e: PointerEvent) {
  const target = e.target as Element | null
  const card = target?.closest?.('.glass') as HTMLElement | null
  if (!card) return
  const rect = card.getBoundingClientRect()
  card.style.setProperty('--mx', `${e.clientX - rect.left}px`)
  card.style.setProperty('--my', `${e.clientY - rect.top}px`)
}

onMounted(() => document.addEventListener('pointermove', onPointerMove))
onUnmounted(() => document.removeEventListener('pointermove', onPointerMove))
</script>

<template>
  <div class="aurora"><i></i><i></i><i></i><i></i></div>
  <div class="app">
    <nav class="dock" aria-label="主导航">
      <RouterLink class="logo" to="/" aria-label="返回总览">S</RouterLink>
      <RouterLink
        v-for="m in menus"
        :key="m.name"
        class="nav"
        :class="{ on: route.name === m.name }"
        :to="m.path"
        :title="m.label"
        :aria-label="m.label"
      >
        <component :is="m.icon" :size="20" :stroke-width="1.6" />
        <i v-if="m.dot" class="dot"></i>
      </RouterLink>
      <div class="grow"></div>
      <button class="me" type="button" :title="`${auth.name || '管理员'} · 退出登录`" :aria-label="`${auth.name || '管理员'} · 退出登录`" @click="logout">
        {{ initial }}
      </button>
    </nav>

    <div class="main">
      <header class="top">
        <div class="crumb"><b>SHORTHAND</b><i></i><span>{{ crumb }}</span></div>
        <h1>{{ title }}<span>{{ titleEn }}</span></h1>
        <div class="sp"></div>
        <RouterLink v-if="route.name !== 'dashboard'" class="back" to="/">
          <svg viewBox="0 0 24 24"><path d="M15 18l-6-6 6-6" /></svg>返回总览
        </RouterLink>
        <div class="status"><i></i>ALL SYSTEMS NOMINAL</div>
      </header>

      <router-view />
      <div class="footer-note">实时数据 · 写操作走真实接口 · SHORTHAND ADMIN</div>
    </div>
  </div>
</template>
