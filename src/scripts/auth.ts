/*
 * @Description: 用户登录态 + 当前账单本管理（单账号；账单本通过后端管理，多本可切换）
 *
 * 数据模型：
 *   user (1) ── (N) books（账单本）── (N) projects ── (N) records
 *
 * 本地存储：
 *   ledger-auth-v3   { userId, nickname, token }
 *   ledger-current-book   string  当前选中的 book id
 */
import { ref, computed } from 'vue';

const AUTH_KEY = 'ledger-auth-v3';
const CURRENT_BOOK_KEY = 'ledger-current-book';

export interface IUserInfo {
    userId: string;
    nickname: string;
    token: string;
}

export interface ILedgerBook {
    id: string;
    name: string;
    createdAt: string;
}

function loadUser (): IUserInfo | null {
    try {
        const raw = localStorage.getItem(AUTH_KEY);
        return raw ? JSON.parse(raw) : null;
    } catch { return null; }
}

const user = ref<IUserInfo | null>(loadUser());
const currentBookId = ref<string>(localStorage.getItem(CURRENT_BOOK_KEY) || '');
const books = ref<ILedgerBook[]>([]);

export const token = computed(() => user.value?.token || '');
export const nickname = computed(() => user.value?.nickname || '');
export const userId = computed(() => user.value?.userId || '');

export const allBooks = computed(() => books.value);
export const currentBook = computed<ILedgerBook | null>(() => {
    return books.value.find(b => b.id === currentBookId.value) || null;
});
export const otherBooks = computed(() => {
    return books.value.filter(b => b.id !== currentBookId.value);
});

export function setAuth (info: { userId: string; nickname: string; token: string }) {
    user.value = info;
    localStorage.setItem(AUTH_KEY, JSON.stringify(info));
}

export function clearAuth () {
    user.value = null;
    currentBookId.value = '';
    books.value = [];
    localStorage.removeItem(AUTH_KEY);
    localStorage.removeItem(CURRENT_BOOK_KEY);
}

export function isLoggedIn () {
    return !!token.value;
}

/** 设置账单列表（从后端拉取后写入） */
export function setBooks (list: ILedgerBook[]) {
    books.value = list;
    // 当前选中的账单失效时，自动切到第一个
    if (!list.find(b => b.id === currentBookId.value)) {
        const fallback = list[0]?.id || '';
        currentBookId.value = fallback;
        if (fallback) localStorage.setItem(CURRENT_BOOK_KEY, fallback);
        else localStorage.removeItem(CURRENT_BOOK_KEY);
    }
}

export function switchBook (id: string) {
    if (books.value.find(b => b.id === id)) {
        currentBookId.value = id;
        localStorage.setItem(CURRENT_BOOK_KEY, id);
    }
}
