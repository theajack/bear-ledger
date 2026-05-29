<script setup lang="ts">
import { ref } from 'vue';
import { api } from '../scripts/api';
import { setAuth } from '../scripts/auth';
import { t, locale, toggleLocale } from '../scripts/i18n';

const emit = defineEmits<{
    (e: 'success'): void;
    (e: 'go-login'): void;
}>();

const form = ref({ email: '', nickname: '', password: '', password2: '', emailCode: '' });
const loading = ref(false);
const sending = ref(false);
const cooldown = ref(0);
const errMsg = ref('');

let cooldownTimer: ReturnType<typeof setInterval> | null = null;

const startCooldown = () => {
    cooldown.value = 60;
    if (cooldownTimer) clearInterval(cooldownTimer);
    cooldownTimer = setInterval(() => {
        cooldown.value -= 1;
        if (cooldown.value <= 0 && cooldownTimer) {
            clearInterval(cooldownTimer);
            cooldownTimer = null;
        }
    }, 1000);
};

const sendEmailCode = async () => {
    if (!form.value.email) {
        errMsg.value = t('alertEmailFirst');
        return;
    }
    if (cooldown.value > 0 || sending.value) return;
    errMsg.value = '';
    sending.value = true;
    const res = await api.post('/api/user/send-email-code', { email: form.value.email });
    sending.value = false;
    if (res.success) {
        startCooldown();
    } else {
        errMsg.value = res.msg || t('emailCodeSendFail');
    }
};

const handleRegister = async () => {
    if (!form.value.email) { errMsg.value = t('alertEmail'); return; }
    if (!form.value.nickname) { errMsg.value = t('alertNickname'); return; }
    if (!form.value.password) { errMsg.value = t('alertPassword'); return; }
    if (form.value.password !== form.value.password2) { errMsg.value = t('alertPasswordMismatch'); return; }
    if (!form.value.emailCode) { errMsg.value = t('alertEmailCode'); return; }
    errMsg.value = '';
    loading.value = true;
    const res = await api.post<{ jwt_code: string; user_id: string }>('/api/user/register', {
        email: form.value.email,
        nickname: form.value.nickname,
        password: form.value.password,
        email_code: form.value.emailCode,
    });
    loading.value = false;
    if (res.success && res.data?.jwt_code) {
        setAuth({ token: res.data.jwt_code, userId: res.data.user_id, nickname: form.value.nickname });
        emit('success');
    } else {
        errMsg.value = res.msg || t('registerFail');
    }
};
</script>

<template>
  <div class="auth-page">
    <button class="auth-lang-toggle" @click="toggleLocale" :title="locale === 'zh' ? 'Switch to English' : '切换到中文'">
      {{ locale === 'zh' ? 'EN' : '中' }}
    </button>
    <div class="auth-card">
      <img class="auth-logo" src="/logo-192.jpg" alt="logo" />
      <h2>{{ t('registerTitle') }}</h2>
      <div class="warn-tip">{{ t('registerWarn') }}</div>
      <input v-model="form.email" type="email" :placeholder="t('emailPh')" />
      <input v-model="form.nickname" :placeholder="t('nicknameForLoginPh')" />
      <input v-model="form.password" type="password" :placeholder="t('passwordPh')" />
      <input v-model="form.password2" type="password" :placeholder="t('confirmPasswordPh')" />
      <div class="vcode-row">
        <input v-model="form.emailCode" :placeholder="t('emailCodePh')" maxlength="10" @keyup.enter="handleRegister" />
        <button class="btn-send-code" :disabled="cooldown > 0 || sending" @click="sendEmailCode">
          {{ cooldown > 0 ? `${cooldown}s` : (sending ? t('sendingCode') : t('sendCode')) }}
        </button>
      </div>
      <div class="err" v-if="errMsg">{{ errMsg }}</div>
      <button class="btn-primary" :disabled="loading" @click="handleRegister">
        {{ loading ? t('registering') : t('registerTitle') }}
      </button>
      <div class="tip">
        {{ t('haveAccount') }}<a @click="emit('go-login')">{{ t('toLogin') }}</a>
      </div>
    </div>
  </div>
</template>

<style lang="less" scoped>
.auth-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  background: var(--bg);
  position: relative;
}

.auth-lang-toggle {
  position: absolute;
  top: 16px;
  right: 16px;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  border: 1.5px solid var(--border);
  background: var(--bg-card);
  color: var(--text);
  font-size: 12px;
  font-weight: 800;
  letter-spacing: 0.5px;
  cursor: pointer;
  transition: all 0.2s;
  &:hover { color: var(--primary); border-color: var(--primary); }
  &:active { transform: scale(0.92); }
}

.auth-card {
  width: 100%;
  max-width: 340px;
  background: var(--bg-card);
  border-radius: var(--radius-lg);
  padding: 28px 24px;
  box-shadow: var(--shadow-lg);
  border: 1px solid var(--border);

  .auth-logo {
    display: block;
    width: 64px;
    height: 64px;
    border-radius: 50%;
    margin: 0 auto 8px;
    object-fit: cover;
  }

  h2 {
    text-align: center;
    margin-bottom: 10px;
    color: var(--text);
    font-size: 20px;
    font-weight: 800;
  }

  .warn-tip {
    text-align: center;
    font-size: 12px;
    color: var(--primary);
    margin-bottom: 16px;
    padding: 6px 10px;
    background: var(--primary-light);
    border-radius: var(--radius-sm);
    font-weight: 600;
  }

  input {
    width: 100%;
    padding: 10px 14px;
    margin-bottom: 12px;
    border: 1.5px solid var(--border-input);
    border-radius: var(--radius-sm);
    background: var(--bg-input);
    color: var(--text);
    font-size: 14px;
    transition: border-color 0.2s;

    &::placeholder { color: var(--text-placeholder); }
    &:focus { outline: none; border-color: var(--primary); }
  }

  .vcode-row {
    display: flex;
    gap: 8px;
    margin-bottom: 12px;

    input { flex: 1; margin-bottom: 0; }

    .btn-send-code {
      width: 110px;
      height: 40px;
      border: 1.5px solid var(--border-input);
      border-radius: var(--radius-sm);
      background: var(--bg-input);
      color: var(--primary);
      font-size: 12px;
      font-weight: 700;
      cursor: pointer;
      flex-shrink: 0;
      transition: all 0.2s;

      &:active:not(:disabled) { transform: scale(0.97); }
      &:disabled { opacity: 0.5; cursor: not-allowed; color: var(--text-muted); }
    }
  }

  .err {
    color: var(--danger);
    font-size: 12px;
    margin-bottom: 10px;
    text-align: center;
    font-weight: 600;
  }

  .btn-primary {
    width: 100%;
    padding: 11px;
    background: var(--primary);
    color: var(--primary-text);
    border: none;
    border-radius: var(--radius-sm);
    font-size: 15px;
    font-weight: 700;
    cursor: pointer;
    transition: all 0.2s;
    box-shadow: 0 2px 8px rgba(245, 166, 35, 0.3);

    &:active:not(:disabled) { transform: scale(0.97); background: var(--primary-hover); }
    &:disabled { opacity: 0.6; cursor: not-allowed; }
  }

  .tip {
    margin-top: 16px;
    text-align: center;
    color: var(--text-muted);
    font-size: 13px;

    a {
      color: var(--primary);
      cursor: pointer;
      font-weight: 600;
      &:hover { text-decoration: underline; }
    }
  }
}
</style>
