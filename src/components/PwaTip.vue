<script setup lang="ts">
import { ref, onMounted } from 'vue';

const show = ref(false);
const deferredPrompt = ref<any>(null);
const canInstall = ref(false);
const installed = ref(false);
const showManualTip = ref(false);

const DISMISS_KEY = 'ledger-pwa-tip-dismissed';

function isInPwa () {
    return window.matchMedia('(display-mode: standalone)').matches
        || (navigator as any).standalone === true;
}

onMounted(() => {
    if (isInPwa()) return;
    if (localStorage.getItem(DISMISS_KEY)) return;
    show.value = true;

    window.addEventListener('beforeinstallprompt', (e: any) => {
        e.preventDefault();
        deferredPrompt.value = e;
        canInstall.value = true;
    });

    window.addEventListener('appinstalled', () => {
        installed.value = true;
        showManualTip.value = false;
        canInstall.value = false;
        deferredPrompt.value = null;
        setTimeout(() => { show.value = false; }, 2000);
    });
});

function dismiss () {
    show.value = false;
    localStorage.setItem(DISMISS_KEY, '1');
}

async function handleInstall () {
    if (!deferredPrompt.value) { showManualTip.value = true; return; }
    deferredPrompt.value.prompt();
    const { outcome } = await deferredPrompt.value.userChoice;
    if (outcome === 'accepted') { installed.value = true; setTimeout(() => { show.value = false; }, 2000); }
    else { showManualTip.value = true; }
    deferredPrompt.value = null;
    canInstall.value = false;
}
</script>

<template>
  <Transition name="slide">
    <div class="pwa-tip" v-if="show">
      <div class="pwa-tip-content">
        <span class="pwa-tip-text" v-if="installed">✅ 添加成功！</span>
        <template v-else>
          <span class="pwa-tip-text">添加到主屏幕，下次使用更方便</span>
          <div class="pwa-tip-actions">
            <button class="pwa-btn-install" @click="handleInstall">添加</button>
            <button class="pwa-btn-close" @click="dismiss">✕</button>
          </div>
        </template>
      </div>
      <div class="pwa-manual-tip" v-if="showManualTip && !installed">
        如未添加成功，请在浏览器设置中查找「添加到桌面/主屏幕」手动添加
      </div>
    </div>
  </Transition>
</template>

<style lang="less" scoped>
.slide-enter-active, .slide-leave-active { transition: transform 0.3s ease, opacity 0.3s ease; }
.slide-enter-from, .slide-leave-to { transform: translateY(-100%); opacity: 0; }

.pwa-tip {
  position: fixed;
  top: 0; left: 0; right: 0;
  z-index: 9999;
  padding: 8px 12px;
  background: var(--bg-header);
  backdrop-filter: blur(12px);
  border-bottom: 1px solid var(--border);
}

.pwa-tip-content {
  max-width: 640px;
  margin: 0 auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.pwa-tip-text { font-size: 12px; color: var(--text); font-weight: 600; }

.pwa-tip-actions { display: flex; align-items: center; gap: 8px; flex-shrink: 0; }

.pwa-btn-install {
  padding: 4px 12px;
  border-radius: 6px;
  border: none;
  background: var(--primary);
  color: var(--primary-text);
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
  &:active { opacity: 0.8; }
}

.pwa-btn-close {
  width: 22px; height: 22px;
  border-radius: var(--radius-full);
  border: 1px solid var(--border);
  background: var(--bg-card);
  color: var(--text-muted);
  font-size: 12px;
  cursor: pointer;
  display: flex; align-items: center; justify-content: center;
  &:active { background: var(--danger-light); }
}

.pwa-manual-tip {
  max-width: 640px;
  margin: 5px auto 0;
  font-size: 11px;
  color: var(--primary);
  line-height: 1.4;
  font-weight: 600;
}
</style>
