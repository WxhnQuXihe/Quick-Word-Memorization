<script setup lang="ts">
import { confirmState, settleConfirm } from '../ui/confirm'
</script>

<template>
  <Teleport to="body">
    <div class="scrim" :class="{ on: confirmState.open }" @click="settleConfirm(false)"></div>
    <div class="modal" :class="{ on: confirmState.open }" role="dialog" aria-modal="true" style="z-index:80">
      <div class="modal-head">
        <div><h3>{{ confirmState.title }}</h3></div>
        <button class="modal-close" type="button" aria-label="关闭" @click="settleConfirm(false)">
          <svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>
        </button>
      </div>
      <p style="font-size:12.5px;line-height:1.8;color:var(--ink-3)">{{ confirmState.message }}</p>
      <div class="modal-foot">
        <button class="btn" type="button" @click="settleConfirm(false)">{{ confirmState.cancelText }}</button>
        <button class="btn" :class="confirmState.danger ? 'danger' : 'primary'" type="button" @click="settleConfirm(true)">
          {{ confirmState.confirmText }}
        </button>
      </div>
    </div>
  </Teleport>
</template>
