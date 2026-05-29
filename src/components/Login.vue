<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { api } from '../scripts/api';
import { setAuth } from '../scripts/auth';
import { t, locale, toggleLocale } from '../scripts/i18n';

const emit = defineEmits<{
    (e: 'success'): void;
    (e: 'go-register'): void;
}>();

const CRED_KEY = 'ledger-login-cred';
const savedCred = localStorage.getItem(CRED_KEY);
const parsedCred = savedCred ? JSON.parse(savedCred) : null;

const form = ref({ nickname: parsedCred?.nickname || '', password: parsedCred?.password || '', vcode: '' });
const vcodeSvg = ref('');
const vcodeId = ref('');
const loading = ref(false);
const errMsg = ref('');

const loadVcode = async () => {
    const res = await api.get<{ svg: string; id: string }>('/api/util/vcode?width=120&height=40');
    if (res.success && res.data) {
        vcodeSvg.value = res.data.svg || '';
        vcodeId.value = res.data.id || '';
    } else {
        errMsg.value = res.msg || t('vcodeLoadFail');
    }
};

const handleLogin = async () => {
    if (!form.value.nickname || !form.value.password) {
        errMsg.value = t('alertNicknamePassword');
        return;
    }
    if (!form.value.vcode) {
        errMsg.value = t('alertVcode');
        return;
    }
    errMsg.value = '';
    loading.value = true;
    const res = await api.post<{ jwt_code: string; user_id: string }>('/api/user/login', {
        nickname: form.value.nickname,
        password: form.value.password,
        vcode: form.value.vcode,
        vcode_id: vcodeId.value,
    });
    loading.value = false;
    if (res.success && res.data?.jwt_code) {
        localStorage.setItem(CRED_KEY, JSON.stringify({ nickname: form.value.nickname, password: form.value.password }));
        setAuth({ token: res.data.jwt_code, userId: res.data.user_id, nickname: form.value.nickname });
        emit('success');
    } else {
        errMsg.value = res.msg || t('loginFail');
        form.value.vcode = '';
        loadVcode();
    }
};

onMounted(loadVcode);
</script>

<template>
  <div class="auth-page">
    <button class="auth-lang-toggle" @click="toggleLocale" :title="locale === 'zh' ? 'Switch to English' : '切换到中文'">
      {{ locale === 'zh' ? 'EN' : '中' }}
    </button>
    <div class="auth-card">
      <img class="auth-logo" src="/logo-192.jpg" alt="logo" />
      <h2>{{ t('appName') }}</h2>
      <input v-model="form.nickname" :placeholder="t('nicknamePh')" />
      <input v-model="form.password" type="password" :placeholder="t('passwordPh')" />
      <div class="vcode-row">
        <input v-model="form.vcode" :placeholder="t('vcodePh')" maxlength="10" @keyup.enter="handleLogin" />
        <div class="vcode-img" v-html="vcodeSvg" @click="loadVcode" :title="t('vcodeRefreshTitle')"></div>
      </div>
      <div class="err" v-if="errMsg">{{ errMsg }}</div>
      <button class="btn-primary" :disabled="loading" @click="handleLogin">
        {{ loading ? t('loggingIn') : t('loginBtn') }}
      </button>
      <div class="tip">
        {{ t('noAccount') }}<a @click="emit('go-register')">{{ t('toRegister') }}</a>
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
    margin-bottom: 20px;
    color: var(--text);
    font-size: 20px;
    font-weight: 800;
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

    input {
      flex: 1;
      margin-bottom: 0;
    }

    .vcode-img {
      width: 110px;
      height: 40px;
      background: #fff;
      border-radius: var(--radius-sm);
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
      border: 1.5px solid var(--border-input);
      flex-shrink: 0;

      :deep(svg) {
        width: 100%;
        height: 100%;
      }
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
