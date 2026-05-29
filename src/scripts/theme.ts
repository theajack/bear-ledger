/*
 * @Description: 主题管理
 */
import { ref, watch } from 'vue';

export type ThemeMode = 'light' | 'dark';

const THEME_KEY = 'ledger-theme';

function getInitialTheme (): ThemeMode {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
    return 'light';
}

export const theme = ref<ThemeMode>(getInitialTheme());

export function toggleTheme () {
    theme.value = theme.value === 'light' ? 'dark' : 'light';
}

watch(theme, (val) => {
    localStorage.setItem(THEME_KEY, val);
    document.documentElement.setAttribute('data-theme', val);
}, { immediate: true });
