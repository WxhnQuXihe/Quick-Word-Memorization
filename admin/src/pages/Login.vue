<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { ArrowRight } from 'lucide-vue-next'
import { adminLogin } from '../api/admin'
import { useAuthStore } from '../stores/auth'

const router = useRouter()
const auth = useAuthStore()
const username = ref('admin')
const password = ref('')
const loading = ref(false)

async function submit() {
  if (!username.value || !password.value) {
    ElMessage.warning('请输入账号和密码')
    return
  }
  loading.value = true
  try {
    const res = await adminLogin(username.value, password.value)
    auth.setLogin(res.token, res.nickname || res.username)
    router.push('/')
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="login-page">
    <section class="intro">
      <div class="intro-top">
        <span class="seal serif">神</span>
        <span class="intro-kicker">SHORTHAND / ADMIN</span>
      </div>
      <div class="intro-copy">
        <h1 class="serif">把每一本书，<br />放回它该在的位置。</h1>
        <p>词书、词条、导入与反馈。这里只处理必要的事。</p>
      </div>
      <div class="intro-foot">内部管理台 · 仅限本人使用</div>
    </section>

    <section class="form-side">
      <div class="login-card">
        <div class="card-head">
          <span class="card-index">01 / 管理入口</span>
          <h2 class="serif">回到书桌</h2>
          <p>使用管理员账号继续。</p>
        </div>
        <form @submit.prevent="submit">
          <label for="admin-user">账号</label>
          <el-input id="admin-user" v-model="username" placeholder="admin" size="large" />
          <label for="admin-pass">密码</label>
          <el-input id="admin-pass" v-model="password" type="password" show-password placeholder="请输入密码" size="large" @keyup.enter="submit" />
          <el-button type="primary" size="large" :loading="loading" class="submit" @click="submit">
            进入书桌 <ArrowRight :size="16" />
          </el-button>
        </form>
        <div class="foot">神也背单词 · Shorthand</div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.login-page { min-height: 100vh; display: grid; grid-template-columns: 1.1fr .9fr; background: var(--bg); }
.intro { min-height: 100vh; padding: 42px clamp(30px, 6vw, 88px); display: flex; flex-direction: column; justify-content: space-between; background: var(--panel); border-right: 1px solid var(--line); }
.intro-top { display: flex; align-items: center; gap: 12px; }
.seal { width: 38px; height: 38px; display: grid; place-items: center; background: var(--accent); color: #fffdf8; font-size: 22px; }
.intro-kicker { color: var(--muted); font-size: 10px; letter-spacing: .08em; }
.intro-copy { max-width: 580px; }
.intro-copy h1 { margin: 0; font-size: clamp(38px, 5vw, 72px); line-height: 1.25; font-weight: 500; letter-spacing: -.06em; }
.intro-copy p { max-width: 360px; margin: 24px 0 0; color: var(--muted); font-size: 14px; }
.intro-foot { color: var(--muted); font-size: 10px; letter-spacing: .06em; }
.form-side { display: grid; place-items: center; padding: 30px 20px; }
.login-card { width: min(390px, 100%); }
.card-head { margin-bottom: 32px; }
.card-index { color: var(--muted); font-size: 10px; letter-spacing: .06em; }
.card-head h2 { margin: 10px 0 6px; font-size: 32px; font-weight: 500; letter-spacing: -.05em; }
.card-head p { margin: 0; color: var(--muted); font-size: 13px; }
label { display: block; margin: 17px 0 7px; color: var(--muted); font-size: 11px; }
.submit { display: flex; width: 100%; align-items: center; justify-content: center; gap: 8px; margin-top: 26px; }
.foot { margin-top: 26px; padding-top: 14px; border-top: 1px solid var(--line); color: var(--muted); font-size: 10px; }
@media (max-width: 780px) {
  .login-page { grid-template-columns: 1fr; }
  .intro { min-height: 38vh; padding: 28px 22px 26px; border-right: 0; border-bottom: 1px solid var(--line); }
  .intro-copy h1 { font-size: 38px; }
  .intro-copy p, .intro-foot { display: none; }
  .form-side { padding: 32px 22px 60px; }
}
</style>
