<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { LayoutDashboard, Megaphone, LibraryBig, FileText, Upload, Users, MessageSquare, KeyRound, LogOut } from 'lucide-vue-next'
import { ElMessage } from 'element-plus'
import { changeAdminPassword } from '../api/admin'
import { useAuthStore } from '../stores/auth'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const pwdDialog = ref(false)
const oldPwd = ref('')
const newPwd = ref('')
const saving = ref(false)

const menus = [
  { name: 'dashboard', label: '总览', icon: LayoutDashboard, path: '/' },
  { name: 'announcements', label: '公告', icon: Megaphone, path: '/announcements' },
  { name: 'wordbooks', label: '词书', icon: LibraryBig, path: '/wordbooks' },
  { name: 'words', label: '词条', icon: FileText, path: '/words' },
  { name: 'imports', label: '导入', icon: Upload, path: '/imports' },
  { name: 'users', label: '用户', icon: Users, path: '/users' },
  { name: 'feedback', label: '反馈', icon: MessageSquare, path: '/feedback' }
]

const title = computed(() => (route.meta.title as string) || '总览')

function go(path: string) {
  router.push(path)
}
function logout() {
  auth.logout()
  router.push('/login')
}
async function savePassword() {
  if (newPwd.value.length < 6) return ElMessage.warning('新密码至少 6 位')
  saving.value = true
  try {
    await changeAdminPassword(oldPwd.value, newPwd.value)
    ElMessage.success('密码已修改，请重新登录')
    pwdDialog.value = false
    logout()
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div class="shell">
    <aside class="rail">
      <div class="brand">
        <div class="brand-mark serif">神</div>
        <div class="brand-copy">
          <b>神也背单词</b>
          <span>书桌 / ADMIN</span>
        </div>
      </div>
      <nav class="nav" aria-label="后台导航">
        <button
          v-for="m in menus"
          :key="m.name"
          type="button"
          :class="{ active: route.name === m.name }"
          @click="go(m.path)"
        >
          <component :is="m.icon" :size="17" :stroke-width="1.7" />
          <span>{{ m.label }}</span>
        </button>
      </nav>
      <div class="rail-foot">
        <span>SHORTHAND</span>
        <span>内部管理 / 仅限本人</span>
      </div>
    </aside>

    <main class="main">
      <header class="top">
        <div class="heading">
          <div class="eyebrow">书桌 · 管理</div>
          <h1 class="serif">{{ title }}</h1>
        </div>
        <div class="status"><span class="dot"></span> 服务运行中</div>
        <el-dropdown trigger="click">
          <button class="avatar" type="button" aria-label="管理员菜单">{{ (auth.name || '管').toLowerCase() === 'admin' ? '管' : (auth.name || '管').slice(0, 1) }}</button>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item @click="pwdDialog = true"><KeyRound :size="14" /> 修改密码</el-dropdown-item>
              <el-dropdown-item divided @click="logout"><LogOut :size="14" /> 退出登录</el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
      </header>
      <router-view />
    </main>

    <el-dialog v-model="pwdDialog" title="修改管理员密码" width="420px">
      <el-form label-position="top">
        <el-form-item label="当前密码"><el-input v-model="oldPwd" type="password" show-password /></el-form-item>
        <el-form-item label="新密码"><el-input v-model="newPwd" type="password" show-password placeholder="至少 6 位" /></el-form-item>
      </el-form>
      <template #footer><el-button @click="pwdDialog = false">取消</el-button><el-button type="primary" :loading="saving" @click="savePassword">保存</el-button></template>
    </el-dialog>
  </div>
</template>

<style scoped>
.shell { display: grid; grid-template-columns: 220px minmax(0, 1fr); min-height: 100vh; }
.rail {
  position: sticky; top: 0; height: 100vh; display: flex; flex-direction: column;
  padding: 22px 16px 18px; background: var(--panel); border-right: 1px solid var(--line);
}
.brand { display: flex; align-items: center; gap: 11px; padding: 0 8px 20px; border-bottom: 1px solid var(--line); }
.brand-mark { width: 36px; height: 36px; display: grid; place-items: center; background: var(--accent); color: #fffdf8; font-size: 21px; }
.brand-copy b { display: block; font-size: 14px; font-weight: 600; letter-spacing: -.02em; }
.brand-copy span { display: block; margin-top: 1px; color: var(--muted); font-size: 9px; letter-spacing: .08em; }
.nav { display: flex; flex-direction: column; gap: 2px; margin-top: 18px; }
.nav button {
  display: flex; align-items: center; gap: 10px; width: 100%; height: 40px; padding: 0 10px;
  border: 0; border-radius: 6px; background: transparent; color: var(--muted); text-align: left; cursor: pointer;
  transition: color .18s var(--ease, ease), background .18s var(--ease, ease);
}
.nav button:hover { background: var(--panel-2); color: var(--ink); }
.nav button.active { background: #eef0ff; color: var(--accent); font-weight: 600; }
.rail-foot { margin-top: auto; padding: 16px 8px 0; border-top: 1px solid var(--line); color: var(--muted); font-size: 9px; line-height: 1.8; letter-spacing: .06em; }
.rail-foot span { display: block; }
.main { min-width: 0; padding: 28px clamp(20px, 3.5vw, 50px) 56px; background: var(--bg); }
.top { display: flex; align-items: flex-end; gap: 18px; margin-bottom: 26px; padding-bottom: 16px; border-bottom: 1px solid var(--line); }
.heading { flex: 1; min-width: 0; }
.eyebrow { color: var(--muted); font-size: 10px; letter-spacing: .08em; margin-bottom: 4px; }
h1 { margin: 0; font-size: 30px; line-height: 1.15; font-weight: 500; letter-spacing: -.04em; }
.status { display: flex; align-items: center; gap: 7px; padding: 6px 10px; border: 1px solid var(--line); color: var(--muted); font-size: 10px; }
.status .dot { width: 6px; height: 6px; border-radius: 50%; background: var(--ok, #12b76a); }
.avatar {
  width: 34px; height: 34px; border: 1px solid var(--line); border-radius: 6px; background: var(--panel-2);
  color: var(--accent); font-size: 15px; cursor: pointer;
}
@media (max-width: 860px) {
  .shell { grid-template-columns: 1fr; }
  .rail { position: static; height: auto; padding: 14px 16px; }
  .brand { padding-bottom: 12px; }
  .nav { flex-direction: row; overflow-x: auto; margin-top: 12px; gap: 4px; }
  .nav button { width: auto; flex: none; height: 34px; padding: 0 9px; }
  .nav button span { font-size: 12px; }
  .rail-foot { display: none; }
  .main { padding: 20px 16px 40px; }
}
</style>
