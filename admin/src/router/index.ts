import { createRouter, createWebHistory } from 'vue-router'
import AdminLayout from '../layouts/AdminLayout.vue'

const router = createRouter({
  history: createWebHistory('/admin/'),
  routes: [
    { path: '/login', name: 'login', component: () => import('../pages/Login.vue'), meta: { title: '登录' } },
    {
      path: '/',
      component: AdminLayout,
      children: [
        { path: '', name: 'dashboard', component: () => import('../pages/Dashboard.vue'), meta: { title: '总览', en: 'Overview', crumb: 'OVERVIEW' } },
        { path: 'wordbooks', name: 'wordbooks', component: () => import('../pages/Wordbooks.vue'), meta: { title: '词书', en: 'Wordbooks', crumb: 'WORDBOOKS' } },
        { path: 'words', name: 'words', component: () => import('../pages/Words.vue'), meta: { title: '词条', en: 'Words', crumb: 'WORDS' } },
        { path: 'imports', name: 'imports', component: () => import('../pages/Imports.vue'), meta: { title: '导入', en: 'Imports', crumb: 'IMPORTS' } },
        { path: 'users', name: 'users', component: () => import('../pages/Users.vue'), meta: { title: '用户', en: 'Users', crumb: 'USERS' } },
        { path: 'feedback', name: 'feedback', component: () => import('../pages/Feedback.vue'), meta: { title: '反馈', en: 'Feedback', crumb: 'FEEDBACK' } },
        { path: 'announcements', name: 'announcements', component: () => import('../pages/Announcements.vue'), meta: { title: '公告', en: 'Announcements', crumb: 'ANNOUNCEMENTS' } },
        { path: 'system', name: 'system', component: () => import('../pages/System.vue'), meta: { title: '系统与接口', en: 'System', crumb: 'SYSTEM' } }
      ]
    }
  ]
})

router.beforeEach((to) => {
  const token = localStorage.getItem('admin_token')
  if (!token && to.name !== 'login') return { name: 'login' }
  if (token && to.name === 'login') return { name: 'dashboard' }
})

router.afterEach((to) => {
  document.title = `${to.meta.title || 'Admin'} · Shorthand Admin`
})

export default router
