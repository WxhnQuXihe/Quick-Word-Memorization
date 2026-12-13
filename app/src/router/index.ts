import { createRouter, createWebHistory } from 'vue-router'
import { Capacitor } from '@capacitor/core'

const router = createRouter({
  history: createWebHistory('/'),
  routes: [
    { path: '/', name: 'landing', component: () => import('../pages/Landing.vue') },
    { path: '/login', name: 'login', component: () => import('../pages/Login.vue') },
    { path: '/shelf', name: 'shelf', component: () => import('../pages/Shelf.vue') },
    { path: '/study/:bookId', name: 'study', component: () => import('../pages/Study.vue') },
    { path: '/me', name: 'me', component: () => import('../pages/Me.vue') },
    { path: '/favorites', name: 'favorites', component: () => import('../pages/Favorites.vue') },
    { path: '/favorites/study', name: 'favorite-study', component: () => import('../pages/FavoriteStudy.vue') },
    { path: '/known', name: 'known', component: () => import('../pages/Known.vue') },
    { path: '/books/:bookId/words', name: 'all-words', component: () => import('../pages/AllWords.vue') }
  ]
})

const publicPages = new Set(['landing', 'login', 'shelf', 'all-words'])

router.beforeEach((to) => {
  const token = localStorage.getItem('app_token')
  if (Capacitor.isNativePlatform() && to.name === 'landing') return { name: 'shelf' }
  if (token && to.name === 'login') return { name: 'shelf' }
  if (publicPages.has(String(to.name))) return true
  if (!token) return { name: 'login', query: { redirect: to.fullPath } }
})

export default router
