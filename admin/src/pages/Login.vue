<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { adminLogin } from '../api/admin'
import { useAuthStore } from '../stores/auth'
import { toast } from '../ui/toast'

const router = useRouter()
const auth = useAuthStore()
const username = ref('admin')
const password = ref('')
const showPassword = ref(false)
const loading = ref(false)

async function submit() {
  if (!username.value || !password.value) {
    toast('请输入账号和密码')
    return
  }
  loading.value = true
  try {
    const res = await adminLogin(username.value, password.value)
    auth.setLogin(res.token, res.nickname || res.username)
    await router.push('/')
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="login-page">
    <div class="aurora"><i></i><i></i><i></i><i></i></div>
    <main class="glass card">
    <section class="brand">
      <div class="logo">S</div>
      <div class="word">Shorthand<em>神也背单词 · 管理后台</em></div>
      <p>一个人的控制台。词书、词条、导入、用户、反馈与公告，都收在这一块玻璃后面。</p>
      <div class="grow"></div>
      <div class="sys">
        <div><i></i>API GATEWAY · /api/admin</div>
        <div><i></i>MYSQL 8 · SHORTHAND</div>
        <div><i></i>BUILD 0.6.9 · SHORTHAND ADMIN</div>
      </div>
    </section>
    <section class="form">
      <div class="eyebrow">ADMIN LOGIN · 管理员登录</div>
      <h2>欢迎回来</h2>
      <div class="sub">仅管理员可进入。登录态由 token 维持，过期后自动回到这里。</div>
      <form @submit.prevent="submit">
        <div class="form-row">
          <label for="admin-user">用户名 username</label>
          <input id="admin-user" v-model="username" class="field" autocomplete="username" />
        </div>
        <div class="form-row">
          <label for="admin-pass">密码 password</label>
          <div class="pw-wrap">
            <input id="admin-pass" v-model="password" class="field" :type="showPassword ? 'text' : 'password'" autocomplete="current-password" placeholder="请输入密码" />
            <button class="pw-toggle" type="button" :aria-label="showPassword ? '隐藏密码' : '显示密码'" @click="showPassword = !showPassword">
              <svg viewBox="0 0 24 24"><path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z" /><circle cx="12" cy="12" r="2.8" /></svg>
            </button>
          </div>
        </div>
        <div class="opt"><span>登录态由 token 维持 · 默认 90 天</span><span>忘记密码请联系自己</span></div>
        <button class="btn primary" type="submit" :disabled="loading">{{ loading ? '正在登录…' : '进入控制台' }}</button>
      </form>
      <div class="api">
        <span class="api-tag"><b class="post">POST</b><span>/api/admin/auth/login</span></span>
        <span>→ LoginVo · token</span>
      </div>
      <div class="foot">SHORTHAND ADMIN · LIQUID GLASS</div>
    </section>
    </main>
  </div>
</template>

<style scoped>
.login-page { min-height: 100vh; display: grid; place-items: center; padding: 28px; position: relative; }
.card { width: min(920px, 96vw); display: grid; grid-template-columns: 1.05fr 1fr; border-radius: 30px; }
.brand { padding: 38px 36px 34px; display: flex; flex-direction: column; position: relative; border-right: 1px solid var(--line-2); min-height: 520px; }
.brand::after { content: ""; position: absolute; inset: 0; background: radial-gradient(80% 60% at 10% 0%, rgba(140,244,255,.14), transparent 60%); pointer-events: none; }
.brand .logo { width: 52px; height: 52px; border-radius: 17px; display: grid; place-items: center; font-weight: 700; font-size: 23px; color: #04131A; position: relative;
  background: conic-gradient(from 210deg, #E9FBFF, #8ED9FF, #4C7DFF, #B9FFF4, #E9FBFF); box-shadow: 0 12px 30px -10px rgba(110,200,255,.8), inset 0 1px 0 rgba(255,255,255,.8); }
.brand .word { margin-top: 30px; font-size: 46px; font-weight: 600; letter-spacing: -.035em; line-height: 1; }
.brand .word em { display: block; font-family: Georgia, serif; font-weight: 300; font-style: italic; font-size: 19px; color: var(--ink-3); letter-spacing: .02em; margin-top: 12px; }
.brand p { margin-top: 18px; font-size: 12.5px; line-height: 1.85; color: var(--ink-3); max-width: 31ch; }
.brand .grow { flex: 1; }
.brand .sys { display: flex; flex-direction: column; gap: 8px; }
.brand .sys div { display: flex; align-items: center; gap: 9px; font-family: var(--mono); font-size: 9.5px; letter-spacing: .14em; color: var(--ink-3); text-transform: uppercase; }
.brand .sys i { width: 5px; height: 5px; border-radius: 50%; background: var(--ok); box-shadow: 0 0 10px rgba(91,231,176,.8); }
.form { padding: 40px 38px 34px; display: flex; flex-direction: column; justify-content: center; }
.form .eyebrow { margin-bottom: 10px; }
.form h2 { font-size: 26px; font-weight: 600; letter-spacing: -.02em; }
.form .sub { font-size: 12.5px; color: var(--ink-3); margin-top: 7px; line-height: 1.7; }
.form form { margin-top: 26px; }
.form .form-row { margin-bottom: 15px; }
.pw-wrap { position: relative; }
.pw-wrap input { padding-right: 44px; }
.pw-toggle { position: absolute; right: 6px; top: 5px; width: 30px; height: 28px; border-radius: 8px; display: grid; place-items: center; color: var(--ink-3); }
.pw-toggle:hover { color: var(--ink); background: rgba(255,255,255,.06); }
.pw-toggle svg { width: 15px; height: 15px; fill: none; stroke: currentColor; stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; }
.form .opt { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin: 2px 0 18px; font-size: 11.5px; color: var(--ink-3); }
.form .btn.primary { width: 100%; height: 44px; border-radius: 13px; font-size: 13.5px; }
.form .api { margin-top: 20px; display: flex; align-items: center; gap: 8px; font-family: var(--mono); font-size: 9px; letter-spacing: .1em; color: var(--ink-3); flex-wrap: wrap; }
.form .foot { margin-top: auto; padding-top: 22px; font-family: var(--mono); font-size: 9px; letter-spacing: .14em; color: var(--ink-3); }

@media (max-width: 780px) {
  .login-page { padding: 14px; }
  .card { grid-template-columns: 1fr; border-radius: 24px; }
  .brand { min-height: 0; border-right: 0; border-bottom: 1px solid var(--line-2); padding: 26px 24px 22px; }
  .brand .word { font-size: 34px; margin-top: 20px; }
  .brand .word em { font-size: 15px; }
  .brand p { display: none; }
  .brand .sys { display: none; }
  .form { padding: 26px 24px 28px; }
  .form h2 { font-size: 22px; }
  .form .opt { flex-direction: column; align-items: flex-start; gap: 4px; }
}
</style>
