<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount, computed } from 'vue';
import { api } from '../scripts/api';
import {
    nickname, clearAuth,
    currentBook, otherBooks, allBooks,
    setBooks, switchBook,
    type ILedgerBook,
} from '../scripts/auth';
import { theme, toggleTheme } from '../scripts/theme';
import { t, locale, toggleLocale } from '../scripts/i18n';
import { exportAllBooksToXlsx } from '../scripts/export';
import DatePicker from './DatePicker.vue';

const emit = defineEmits<{
    (e: 'logout'): void;
}>();

interface IPaymentRecord {
    id: string;
    money: number;
    date: string;
    note?: string;
    createdAt: string;
}

interface IProject {
    id: string;
    bookId: string;
    content: string;
    totalMoney: number;
    date: string;
    records: IPaymentRecord[];
    createdAt: string;
}

const projects = ref<IProject[]>([]);
const showAddProjectModal = ref(false);
const showEditProjectModal = ref(false);
const showDeleteProjectConfirm = ref(false);
const showAddRecordModal = ref(false);
const showEditRecordModal = ref(false);
const showDeleteRecordConfirm = ref(false);
const showMenu = ref(false);

// 账单本相关
const showCreateBookModal = ref(false);
const showRenameBookModal = ref(false);
const showDeleteBookConfirm = ref(false);
const bookForm = ref({ id: '', name: '' });

// 排序 / 搜索
type SortKey = 'time-asc' | 'time-desc' | 'budget-asc' | 'budget-desc';
const SORT_KEY_STORAGE = 'ledger-sort-key';
const sortKey = ref<SortKey>((localStorage.getItem(SORT_KEY_STORAGE) as SortKey) || 'time-asc');
const showSortMenu = ref(false);
const showSearchBar = ref(false);

// 是否显示每个项目下的支出记录列表，持久化
const SHOW_RECORDS_STORAGE = 'ledger-show-records';
const showRecords = ref<boolean>(localStorage.getItem(SHOW_RECORDS_STORAGE) !== '0');
const toggleShowRecords = () => {
    showRecords.value = !showRecords.value;
    localStorage.setItem(SHOW_RECORDS_STORAGE, showRecords.value ? '1' : '0');
};

// 导出
const exporting = ref(false);
const handleExport = async () => {
    if (exporting.value) return;
    exporting.value = true;
    try {
        await exportAllBooksToXlsx(allBooks.value);
    } catch (err) {
        console.error(err);
        alert((err as Error)?.message || 'Export failed');
    } finally {
        exporting.value = false;
    }
};
const searchKeyword = ref('');

const SORT_OPTIONS = computed<{ value: SortKey; label: string }[]>(() => [
    { value: 'time-asc', label: t('sortTimeAsc') },
    { value: 'time-desc', label: t('sortTimeDesc') },
    { value: 'budget-asc', label: t('sortBudgetAsc') },
    { value: 'budget-desc', label: t('sortBudgetDesc') },
]);
const currentSortLabel = computed(
    () => SORT_OPTIONS.value.find(o => o.value === sortKey.value)?.label || t('search'),
);

const setSort = (k: SortKey) => {
    sortKey.value = k;
    localStorage.setItem(SORT_KEY_STORAGE, k);
    showSortMenu.value = false;
};

const toggleSearch = () => {
    showSearchBar.value = !showSearchBar.value;
    if (!showSearchBar.value) searchKeyword.value = '';
};

const currentProject = ref<IProject | null>(null);
const currentRecord = ref<IPaymentRecord | null>(null);
const deleteProjectId = ref('');
const deleteRecordInfo = ref({ projectId: '', recordId: '' });

const projectForm = ref({ content: '', totalMoney: '', date: '', paidMoney: '', isPaid: false, initialNote: '' });
const recordForm = ref({ money: '', date: '', note: '' });

const formatMoneyToWan = (money: number) => {
    const result = (money / 10000).toFixed(2);
    if (result.endsWith('.00')) {
        return result.slice(0, -3);
    }
    return result;
};

const totalBudget = computed(() => {
    return projects.value.reduce((sum, p) => {
        const budget = p.totalMoney > 0 ? p.totalMoney : getProjectPaid(p);
        return sum + budget;
    }, 0).toFixed(2);
});

const totalPaid = computed(() => {
    return projects.value.reduce((sum, p) =>
        sum + p.records.reduce((s, r) => s + r.money, 0), 0
    ).toFixed(2);
});

/** 剩余未付：总预算 - 已付。≤ 0 表示付清 */
const totalRemaining = computed(() => {
    return (parseFloat(totalBudget.value) - parseFloat(totalPaid.value)).toFixed(2);
});

const getProjectPaid = (project: IProject) => {
    return project.records.reduce((sum, r) => sum + r.money, 0);
};

/** 项目剩余未付：仅当设置了预算且预算 > 已付时返回正值，否则 0 */
const getProjectRemaining = (project: IProject) => {
    if (!project.totalMoney || project.totalMoney <= 0) return 0;
    const paid = getProjectPaid(project);
    return Math.max(0, project.totalMoney - paid);
};

/** 渲染用：先按搜索关键字过滤，再按 sortKey 排序 */
const displayProjects = computed<IProject[]>(() => {
    const kw = searchKeyword.value.trim().toLowerCase();
    let list = projects.value;
    if (kw) {
        list = list.filter(p => {
            if (p.content?.toLowerCase().includes(kw)) return true;
            return p.records.some(r => (r.note || '').toLowerCase().includes(kw));
        });
    }
    const sorted = [...list];
    const getTime = (p: IProject) => new Date(p.createdAt).getTime() || 0;
    switch (sortKey.value) {
        case 'time-asc':
            sorted.sort((a, b) => getTime(a) - getTime(b));
            break;
        case 'time-desc':
            sorted.sort((a, b) => getTime(b) - getTime(a));
            break;
        case 'budget-asc':
            sorted.sort((a, b) => (a.totalMoney || 0) - (b.totalMoney || 0));
            break;
        case 'budget-desc':
            sorted.sort((a, b) => (b.totalMoney || 0) - (a.totalMoney || 0));
            break;
    }
    return sorted;
});

// ==================== 账单本 ====================

const fetchBooks = async () => {
    const res = await api.get<ILedgerBook[]>('/api/ledger/books');
    if (res.success && res.data) {
        setBooks(res.data);
        return true;
    }
    if (res.msg && res.msg.includes('登录')) {
        emit('logout');
    }
    return false;
};

const openCreateBook = () => {
    bookForm.value = { id: '', name: '' };
    showCreateBookModal.value = true;
    showMenu.value = false;
};

const handleCreateBook = async () => {
    const name = bookForm.value.name.trim();
    if (!name) { alert(t('alertBookName')); return; }
    const res = await api.post<ILedgerBook>('/api/ledger/books/create', { name });
    if (res.success && res.data) {
        await fetchBooks();
        switchBook(res.data.id);
        showCreateBookModal.value = false;
        await fetchProjects();
    } else {
        alert(res.msg || t('alertCreateFail'));
    }
};

const openRenameBook = () => {
    if (!currentBook.value) return;
    bookForm.value = { id: currentBook.value.id, name: currentBook.value.name };
    showRenameBookModal.value = true;
    showMenu.value = false;
};

const handleRenameBook = async () => {
    const name = bookForm.value.name.trim();
    if (!name) { alert(t('alertBookName')); return; }
    const res = await api.post('/api/ledger/books/rename', { id: bookForm.value.id, name });
    if (res.success) {
        await fetchBooks();
        showRenameBookModal.value = false;
    } else {
        alert(res.msg || t('alertRenameFail'));
    }
};

const openDeleteBook = () => {
    if (!currentBook.value) return;
    if (allBooks.value.length <= 1) { alert(t('alertKeepOneBook')); return; }
    showDeleteBookConfirm.value = true;
    showMenu.value = false;
};

const confirmDeleteBook = async () => {
    if (!currentBook.value) return;
    const res = await api.post('/api/ledger/books/delete', { id: currentBook.value.id });
    if (res.success) {
        await fetchBooks();
        showDeleteBookConfirm.value = false;
        await fetchProjects();
    } else {
        alert(res.msg || t('alertDeleteFail'));
    }
};

const handleSwitchBook = async (id: string) => {
    switchBook(id);
    showMenu.value = false;
    await fetchProjects();
};

// ==================== 项目 / 记录 ====================

const fetchProjects = async () => {
    if (!currentBook.value) {
        projects.value = [];
        return;
    }
    const res = await api.get<IProject[]>(`/api/ledger/list?bookId=${encodeURIComponent(currentBook.value.id)}`);
    if (res.success) {
        projects.value = res.data || [];
    } else if (res.msg && res.msg.includes('登录')) {
        emit('logout');
    }
};

const onPaidChange = () => {
    if (projectForm.value.isPaid) {
        projectForm.value.paidMoney = projectForm.value.totalMoney;
    } else {
        projectForm.value.paidMoney = '';
    }
};

const openAddProject = () => {
    if (!currentBook.value) return;
    currentProject.value = null;
    projectForm.value = { content: '', totalMoney: '', date: new Date().toLocaleDateString(), paidMoney: '', isPaid: false, initialNote: '' };
    showAddProjectModal.value = true;
};

const handleAddProject = async () => {
    if (!currentBook.value) return;
    if (!projectForm.value.content) { alert(t('alertProjectName')); return; }
    const bookId = currentBook.value.id;
    const totalMoney = projectForm.value.totalMoney ? parseFloat(projectForm.value.totalMoney) : 0;
    const res = await api.post('/api/ledger/add', { bookId, content: projectForm.value.content, totalMoney, date: projectForm.value.date });
    if (res.success) {
        if (projectForm.value.paidMoney && parseFloat(projectForm.value.paidMoney) > 0) {
            const listRes = await api.get<IProject[]>(`/api/ledger/list?bookId=${encodeURIComponent(bookId)}`);
            if (listRes.success && listRes.data.length > 0) {
                const newProject = listRes.data[listRes.data.length - 1];
                await api.post('/api/ledger/add-record', { bookId, projectId: newProject.id, money: parseFloat(projectForm.value.paidMoney), date: projectForm.value.date, note: projectForm.value.initialNote || t('initialNoteDefault') });
            }
        }
        showAddProjectModal.value = false;
        fetchProjects();
    }
};

const openEditProject = (project: IProject) => {
    currentProject.value = project;
    const paidAmount = getProjectPaid(project);
    const firstRecord = project.records.length > 0 ? project.records[0] : null;
    projectForm.value = { content: project.content, totalMoney: project.totalMoney > 0 ? project.totalMoney.toString() : '', date: project.date, paidMoney: paidAmount > 0 ? paidAmount.toString() : '', isPaid: project.totalMoney > 0 && paidAmount >= project.totalMoney, initialNote: firstRecord?.note || '' };
    showEditProjectModal.value = true;
};

const handleEditProject = async () => {
    if (!currentProject.value || !currentBook.value || !projectForm.value.content) { alert(t('alertProjectName')); return; }
    const totalMoney = projectForm.value.totalMoney ? parseFloat(projectForm.value.totalMoney) : 0;
    const res = await api.post('/api/ledger/update', { bookId: currentBook.value.id, id: currentProject.value.id, content: projectForm.value.content, totalMoney, date: projectForm.value.date });
    if (res.success) { showEditProjectModal.value = false; currentProject.value = null; fetchProjects(); }
};

const handleDeleteProject = (id: string) => { deleteProjectId.value = id; showDeleteProjectConfirm.value = true; };
const confirmDeleteProject = async () => {
    if (!currentBook.value) return;
    const res = await api.post('/api/ledger/delete', { bookId: currentBook.value.id, id: deleteProjectId.value });
    if (res.success) { showDeleteProjectConfirm.value = false; deleteProjectId.value = ''; fetchProjects(); }
};

const openAddRecord = (project: IProject) => { currentProject.value = project; recordForm.value = { money: '', date: new Date().toLocaleDateString(), note: '' }; showAddRecordModal.value = true; };
const handleAddRecord = async () => {
    if (!currentProject.value || !currentBook.value || !recordForm.value.money) { alert(t('alertMoney')); return; }
    const res = await api.post('/api/ledger/add-record', { bookId: currentBook.value.id, projectId: currentProject.value.id, money: parseFloat(recordForm.value.money), date: recordForm.value.date, note: recordForm.value.note });
    if (res.success) { showAddRecordModal.value = false; currentProject.value = null; fetchProjects(); }
};

const openEditRecord = (project: IProject, record: IPaymentRecord) => { currentProject.value = project; currentRecord.value = record; recordForm.value = { money: record.money.toString(), date: record.date, note: record.note || '' }; showEditRecordModal.value = true; };
const handleEditRecord = async () => {
    if (!currentProject.value || !currentRecord.value || !currentBook.value || !recordForm.value.money) { alert(t('alertMoney')); return; }
    const res = await api.post('/api/ledger/update-record', { bookId: currentBook.value.id, projectId: currentProject.value.id, recordId: currentRecord.value.id, money: parseFloat(recordForm.value.money), date: recordForm.value.date, note: recordForm.value.note });
    if (res.success) { showEditRecordModal.value = false; currentProject.value = null; currentRecord.value = null; fetchProjects(); }
};

const handleDeleteRecord = (projectId: string, recordId: string) => { deleteRecordInfo.value = { projectId, recordId }; showDeleteRecordConfirm.value = true; };
const confirmDeleteRecord = async () => {
    if (!currentBook.value) return;
    const res = await api.post('/api/ledger/delete-record', { bookId: currentBook.value.id, projectId: deleteRecordInfo.value.projectId, recordId: deleteRecordInfo.value.recordId });
    if (res.success) { showDeleteRecordConfirm.value = false; deleteRecordInfo.value = { projectId: '', recordId: '' }; fetchProjects(); }
};

const handleLogout = () => { clearAuth(); showMenu.value = false; emit('logout'); };

const onDocClick = (e: MouseEvent) => {
    const target = e.target as HTMLElement;
    if (showSortMenu.value && !target.closest('.sort-wrap')) {
        showSortMenu.value = false;
    }
    if (showMenu.value && !target.closest('.ledger-name')) {
        showMenu.value = false;
    }
};

onMounted(async () => {
    document.addEventListener('click', onDocClick);
    const ok = await fetchBooks();
    if (ok) await fetchProjects();
});

onBeforeUnmount(() => {
    document.removeEventListener('click', onDocClick);
});
</script>

<template>
  <div class="app">
    <div class="header">
      <div class="header-top">
        <div class="ledger-name" @click="showMenu = !showMenu">
          <img class="bear-icon" src="/logo-192.jpg" alt="" />
          <span class="book-name">{{ currentBook?.name || t('loading') }}</span>
          <span class="arrow">▾</span>
          <div class="menu" v-if="showMenu" @click.stop>
            <div class="menu-section-title">{{ t('sectionBooks') }}</div>
            <div class="menu-item active-account">
              <span class="dot active"></span>
              <span class="menu-item-name">{{ currentBook?.name }}</span>
            </div>
            <div class="menu-item" v-for="b in otherBooks" :key="b.id" @click="handleSwitchBook(b.id)">
              <span class="dot"></span>
              <span class="menu-item-name">{{ b.name }}</span>
            </div>
            <div class="menu-divider"></div>
            <div class="menu-item action" @click="openCreateBook">
              <svg class="menu-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M12 5v14" />
                <path d="M5 12h14" />
              </svg>
              <span class="menu-item-name">{{ t('newBook') }}</span>
            </div>
            <div class="menu-item action" @click="openRenameBook" v-if="currentBook">
              <svg class="menu-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M12 20h9" />
                <path d="M16.5 3.5a2.121 2.121 0 1 1 3 3L7 19l-4 1 1-4 12.5-12.5z" />
              </svg>
              <span class="menu-item-name">{{ t('renameBook') }}</span>
            </div>
            <div class="menu-item action danger" @click="openDeleteBook" v-if="currentBook && allBooks.length > 1">
              <svg class="menu-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M3 6h18" />
                <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
                <path d="M10 11v6" />
                <path d="M14 11v6" />
              </svg>
              <span class="menu-item-name">{{ t('deleteBook') }}</span>
            </div>
            <div class="menu-divider"></div>
            <div class="menu-section-title">{{ t('sectionAccount') }}</div>
            <div class="menu-item user-info">
              <span class="dot"></span>
              <span class="menu-item-name">{{ nickname }}</span>
            </div>
            <div class="menu-item logout" @click="handleLogout">{{ t('logout') }}</div>
          </div>
        </div>
        <div class="header-actions">
          <!-- 语言切换 -->
          <button class="icon-btn lang-toggle" @click="toggleLocale" :title="locale === 'zh' ? 'Switch to English' : '切换到中文'">
            <span class="lang-text">{{ locale === 'zh' ? 'EN' : '中' }}</span>
          </button>
          <!-- 导出 xlsx -->
          <button class="icon-btn" :class="{ active: exporting }" :disabled="exporting" @click="handleExport" :title="t('exportTitle')">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="7 10 12 15 17 10" />
              <line x1="12" x2="12" y1="15" y2="3" />
            </svg>
          </button>
          <!-- 显示/隐藏支出记录 -->
          <button class="icon-btn" :class="{ active: !showRecords }" @click="toggleShowRecords" :title="showRecords ? t('hideRecords') : t('showRecords')">
            <!-- showRecords 时显示眼睛（点击隐藏） -->
            <svg v-if="showRecords" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
              <circle cx="12" cy="12" r="3" />
            </svg>
            <!-- 隐藏时显示斜线眼睛 -->
            <svg v-else viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
              <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" />
              <path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61" />
              <line x1="2" y1="2" x2="22" y2="22" />
            </svg>
          </button>
          <!-- 搜索按钮-->
          <button class="icon-btn" :class="{ active: showSearchBar }" @click="toggleSearch" :title="t('search')">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.3-4.3" />
            </svg>
          </button>
          <!-- 排序按钮 -->
          <div class="sort-wrap">
            <button class="icon-btn" :class="{ active: showSortMenu }" @click.stop="showSortMenu = !showSortMenu" :title="t('sortTitle', { label: currentSortLabel })">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M3 6h18" />
                <path d="M7 12h10" />
                <path d="M10 18h4" />
              </svg>
            </button>
            <div class="sort-menu" v-if="showSortMenu" @click.stop>
              <div
                class="sort-item"
                v-for="o in SORT_OPTIONS"
                :key="o.value"
                :class="{ active: sortKey === o.value }"
                @click="setSort(o.value)"
              >
                {{ o.label }}
              </div>
            </div>
          </div>
          <!-- 主题切换 -->
          <button class="icon-btn theme-toggle" @click="toggleTheme" :title="theme === 'light' ? t('switchDark') : t('switchLight')">
            <!-- 月亮：light 模式时显示，点击切到 dark -->
            <svg v-if="theme === 'light'" class="icon-theme" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
            </svg>
            <!-- 太阳：dark 模式时显示，点击切到 light -->
            <svg v-else class="icon-theme" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <circle cx="12" cy="12" r="4" />
              <path d="M12 2v2" />
              <path d="M12 20v2" />
              <path d="m4.93 4.93 1.41 1.41" />
              <path d="m17.66 17.66 1.41 1.41" />
              <path d="M2 12h2" />
              <path d="M20 12h2" />
              <path d="m4.93 19.07 1.41-1.41" />
              <path d="m17.66 6.34 1.41-1.41" />
            </svg>
          </button>
        </div>
      </div>
      <!-- 搜索栏 -->
      <div class="search-bar" v-if="showSearchBar">
        <svg class="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <circle cx="11" cy="11" r="8" />
          <path d="m21 21-4.3-4.3" />
        </svg>
        <input
          v-model="searchKeyword"
          :placeholder="t('searchPlaceholder')"
          autofocus
        />
        <button class="search-clear" v-if="searchKeyword" @click="searchKeyword = ''" :title="t('clear')">×</button>
      </div>
      <div class="total-info">
        <div class="total-row">
          <span class="total-label budget">{{ t('totalBudget') }} ¥{{ totalBudget }}</span>
          <span class="wan-unit">{{ formatMoneyToWan(parseFloat(totalBudget)) }}{{ t('wanUnit') }}</span>
        </div>
        <div class="total-right">
          <div class="total-row">
            <span class="total-label paid">{{ t('totalPaid') }} ¥{{ totalPaid }}</span>
            <span class="wan-unit paid">{{ formatMoneyToWan(parseFloat(totalPaid)) }}{{ t('wanUnit') }}</span>
          </div>
          <div class="total-row" v-if="parseFloat(totalRemaining) > 0">
            <span class="total-label remaining">{{ t('totalRemaining') }} ¥{{ totalRemaining }}</span>
            <span class="wan-unit remaining">{{ formatMoneyToWan(parseFloat(totalRemaining)) }}{{ t('wanUnit') }}</span>
          </div>
        </div>
      </div>
    </div>

    <div class="list">
      <div class="project-card" v-for="project in displayProjects" :key="project.id">
        <div class="project-header">
          <div class="project-top-row">
            <div class="project-title">
              <span class="paid-tag" v-if="project.totalMoney > 0 && getProjectPaid(project) >= project.totalMoney">✓ {{ t('paidOff') }}</span>
              <span class="project-name">{{ project.content }}</span>
              <span class="project-date">{{ project.date }}</span>
            </div>
            <div class="project-actions">
              <button class="btn-sm btn-add-record" @click="openAddRecord(project)" :disabled="project.totalMoney > 0 && getProjectPaid(project) >= project.totalMoney">{{ t('addRecordShort') }}</button>
              <button class="btn-sm btn-edit" @click="openEditProject(project)">{{ t('edit') }}</button>
              <button class="btn-sm btn-delete" @click="handleDeleteProject(project.id)">{{ t('delete') }}</button>
            </div>
          </div>
          <div class="project-amount">
            <template v-if="project.totalMoney > 0">
              <span class="wan-tag">{{ formatMoneyToWan(project.totalMoney) }}{{ t('wanUnit') }}</span>
              <span class="amount-label">{{ t('budgetLabel') }} ¥{{ project.totalMoney }}</span>
            </template>
            <span class="amount-paid">{{ t('totalPaid') }} ¥{{ getProjectPaid(project).toFixed(2) }}</span>
            <span class="amount-remaining" v-if="getProjectRemaining(project) > 0">
              {{ t('totalRemaining') }} ¥{{ getProjectRemaining(project).toFixed(2) }}
            </span>
          </div>
        </div>
        <div class="records-list" v-if="showRecords && project.records.length > 0">
          <div class="record-item" v-for="record in project.records" :key="record.id">
            <div class="record-info">
              <span class="record-money">¥{{ record.money }}</span>
              <span class="record-date">{{ record.date }}</span>
              <span class="record-note" v-if="record.note">{{ record.note }}</span>
            </div>
            <div class="record-actions">
              <button class="btn-sm btn-edit" @click="openEditRecord(project, record)">{{ t('edit') }}</button>
              <button class="btn-sm btn-delete" @click="handleDeleteRecord(project.id, record.id)">{{ t('delete') }}</button>
            </div>
          </div>
        </div>
        <div class="empty-records" v-else-if="showRecords && project.records.length === 0">{{ t('emptyRecords') }}</div>
      </div>
      <div class="empty" v-if="displayProjects.length === 0">
        <img class="empty-bear" src="/logo-192.jpg" alt="" />
        <div v-if="projects.length === 0">{{ t('emptyProjects') }}</div>
        <div v-else>{{ t('emptySearch', { keyword: searchKeyword }) }}</div>
      </div>
    </div>

    <button class="fab" @click="openAddProject">+</button>

    <!-- 添加项目 -->
    <div class="modal" v-if="showAddProjectModal" @click.self="showAddProjectModal = false">
      <div class="modal-content">
        <h3>{{ t('addProject') }}</h3>
        <input v-model="projectForm.content" :placeholder="t('projectNamePh')" />
        <input v-model="projectForm.totalMoney" type="number" :placeholder="t('totalMoneyPh')" />
        <input v-model="projectForm.paidMoney" type="number" :placeholder="t('paidMoneyPh')" />
        <input v-if="projectForm.paidMoney" v-model="projectForm.initialNote" :placeholder="t('initialNotePh')" />
        <label class="checkbox-label"><input type="checkbox" v-model="projectForm.isPaid" @change="onPaidChange" /> {{ t('isPaidLabel') }}</label>
        <DatePicker v-model="projectForm.date" :placeholder="t('datePh')" />
        <div class="modal-actions">
          <button class="btn-cancel" @click="showAddProjectModal = false">{{ t('cancel') }}</button>
          <button class="btn-confirm" @click="handleAddProject">{{ t('confirm') }}</button>
        </div>
      </div>
    </div>

    <!-- 编辑项目 -->
    <div class="modal" v-if="showEditProjectModal" @click.self="showEditProjectModal = false">
      <div class="modal-content">
        <h3>{{ t('editProject') }}</h3>
        <input v-model="projectForm.content" :placeholder="t('projectNamePh')" />
        <input v-model="projectForm.totalMoney" type="number" :placeholder="t('totalMoneyPh')" />
        <label class="checkbox-label"><input type="checkbox" v-model="projectForm.isPaid" @change="onPaidChange" /> {{ t('isPaidLabel') }}</label>
        <DatePicker v-model="projectForm.date" :placeholder="t('datePh')" />
        <div class="modal-actions">
          <button class="btn-cancel" @click="showEditProjectModal = false">{{ t('cancel') }}</button>
          <button class="btn-confirm" @click="handleEditProject">{{ t('confirm') }}</button>
        </div>
      </div>
    </div>

    <!-- 删除项目 -->
    <div class="modal" v-if="showDeleteProjectConfirm" @click.self="showDeleteProjectConfirm = false">
      <div class="modal-content modal-content-sm">
        <h3>{{ t('confirmDelete') }}</h3>
        <p class="confirm-text">{{ t('confirmDeleteProject') }}</p>
        <div class="modal-actions">
          <button class="btn-cancel" @click="showDeleteProjectConfirm = false">{{ t('cancel') }}</button>
          <button class="btn-confirm btn-danger" @click="confirmDeleteProject">{{ t('delete') }}</button>
        </div>
      </div>
    </div>

    <!-- 添加支出 -->
    <div class="modal" v-if="showAddRecordModal" @click.self="showAddRecordModal = false">
      <div class="modal-content">
        <h3>{{ t('addRecord') }}</h3>
        <input v-model="recordForm.money" type="number" :placeholder="t('recordMoneyPh')" />
        <DatePicker v-model="recordForm.date" :placeholder="t('datePh')" />
        <input v-model="recordForm.note" :placeholder="t('recordNotePh')" />
        <div class="modal-actions">
          <button class="btn-cancel" @click="showAddRecordModal = false">{{ t('cancel') }}</button>
          <button class="btn-confirm" @click="handleAddRecord">{{ t('confirm') }}</button>
        </div>
      </div>
    </div>

    <!-- 编辑支出 -->
    <div class="modal" v-if="showEditRecordModal" @click.self="showEditRecordModal = false">
      <div class="modal-content">
        <h3>{{ t('editRecord') }}</h3>
        <input v-model="recordForm.money" type="number" :placeholder="t('recordMoneyPh')" />
        <DatePicker v-model="recordForm.date" :placeholder="t('datePh')" />
        <input v-model="recordForm.note" :placeholder="t('recordNotePh')" />
        <div class="modal-actions">
          <button class="btn-cancel" @click="showEditRecordModal = false">{{ t('cancel') }}</button>
          <button class="btn-confirm" @click="handleEditRecord">{{ t('confirm') }}</button>
        </div>
      </div>
    </div>

    <!-- 删除记录 -->
    <div class="modal" v-if="showDeleteRecordConfirm" @click.self="showDeleteRecordConfirm = false">
      <div class="modal-content modal-content-sm">
        <h3>{{ t('confirmDelete') }}</h3>
        <p class="confirm-text">{{ t('confirmDeleteRecord') }}</p>
        <div class="modal-actions">
          <button class="btn-cancel" @click="showDeleteRecordConfirm = false">{{ t('cancel') }}</button>
          <button class="btn-confirm btn-danger" @click="confirmDeleteRecord">{{ t('delete') }}</button>
        </div>
      </div>
    </div>

    <!-- 新建账单 -->
    <div class="modal" v-if="showCreateBookModal" @click.self="showCreateBookModal = false">
      <div class="modal-content">
        <h3>{{ t('newBook') }}</h3>
        <input v-model="bookForm.name" :placeholder="t('bookNamePh')" maxlength="30" @keyup.enter="handleCreateBook" />
        <div class="modal-actions">
          <button class="btn-cancel" @click="showCreateBookModal = false">{{ t('cancel') }}</button>
          <button class="btn-confirm" @click="handleCreateBook">{{ t('create') }}</button>
        </div>
      </div>
    </div>

    <!-- 重命名账单 -->
    <div class="modal" v-if="showRenameBookModal" @click.self="showRenameBookModal = false">
      <div class="modal-content">
        <h3>{{ t('renameBook') }}</h3>
        <input v-model="bookForm.name" :placeholder="t('bookNamePh')" maxlength="30" @keyup.enter="handleRenameBook" />
        <div class="modal-actions">
          <button class="btn-cancel" @click="showRenameBookModal = false">{{ t('cancel') }}</button>
          <button class="btn-confirm" @click="handleRenameBook">{{ t('save') }}</button>
        </div>
      </div>
    </div>

    <!-- 删除账单 -->
    <div class="modal" v-if="showDeleteBookConfirm" @click.self="showDeleteBookConfirm = false">
      <div class="modal-content modal-content-sm">
        <h3>{{ t('deleteBook') }}</h3>
        <p class="confirm-text">
          {{ t('confirmDeleteBook', { name: currentBook?.name || '' }) }}<br />
          <span class="confirm-warn">{{ t('deleteBookWarn') }}</span>
        </p>
        <div class="modal-actions">
          <button class="btn-cancel" @click="showDeleteBookConfirm = false">{{ t('cancel') }}</button>
          <button class="btn-confirm btn-danger" @click="confirmDeleteBook">{{ t('delete') }}</button>
        </div>
      </div>
    </div>
  </div>
</template>

<style lang="less">
.app {
  min-height: 100vh;
  max-width: 640px;
  margin: 0 auto;
  padding: 12px;
  padding-bottom: 80px;
}

.header {
  position: sticky;
  top: 0;
  background: var(--bg-header);
  backdrop-filter: blur(12px);
  padding: 10px 12px;
  margin: -12px -12px 10px -12px;
  z-index: 10;
  box-shadow: var(--shadow-header);
  border-bottom: 1px solid var(--border);

  .header-top {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 6px;

    .ledger-name {
      position: relative;
      font-size: 14px;
      color: var(--text);
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 4px;
      font-weight: 700;

      .bear-icon { width: 22px; height: 22px; border-radius: 50%; object-fit: cover; }
      .book-name {
        max-width: 160px;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .arrow { font-size: 10px; color: var(--text-muted); }

      .menu {
        position: absolute;
        top: 100%;
        left: 0;
        margin-top: 4px;
        background: var(--bg-menu);
        border-radius: var(--radius-sm);
        box-shadow: var(--shadow-lg);
        border: 1px solid var(--border);
        z-index: 50;
        min-width: 200px;
        max-width: 260px;
        overflow: hidden;
        padding: 4px 0;

        .menu-section-title {
          font-size: 10px;
          color: var(--text-muted);
          padding: 4px 12px 2px;
          font-weight: 700;
          letter-spacing: 0.5px;
        }

        .menu-item {
          padding: 7px 12px;
          font-size: 13px;
          color: var(--text);
          white-space: nowrap;
          display: flex;
          align-items: center;
          gap: 6px;
          cursor: pointer;
          &:active { background: var(--primary-light); }
          &.active-account { color: var(--primary); font-weight: 700; cursor: default; &:active { background: none; } }
          &.user-info { cursor: default; color: var(--text-secondary); &:active { background: none; } }
          &.logout { color: var(--danger); }
          &.action { color: var(--text-secondary); font-size: 12px; }
          &.action.danger { color: var(--danger); }

          .dot {
            width: 6px; height: 6px; border-radius: 50%; background: var(--border); flex-shrink: 0;
            &.active { background: var(--primary); }
          }

          .menu-icon {
            width: 14px;
            height: 14px;
            flex-shrink: 0;
          }

          .menu-item-name {
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
            flex: 1;
            min-width: 0;
          }
        }

        .menu-divider { height: 1px; background: var(--divider); margin: 4px 0; }
      }
    }

    .header-actions {
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .icon-btn {
      width: 32px;
      height: 32px;
      border-radius: var(--radius-full);
      border: 1.5px solid var(--border);
      background: var(--bg-card);
      color: var(--text);
      cursor: pointer;
      padding: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: all 0.2s;
      flex-shrink: 0;

      svg {
        width: 16px;
        height: 16px;
        transition: transform 0.2s;
      }

      &:hover {
        color: var(--primary);
        border-color: var(--primary);
      }
      &:active { transform: scale(0.9); }
      &.active {
        color: var(--primary);
        border-color: var(--primary);
        background: var(--primary-light);
      }
    }

    .theme-toggle {
      .icon-theme {
        width: 18px;
        height: 18px;
        transition: transform 0.3s ease;
      }
      &:hover .icon-theme { transform: rotate(20deg); }
    }

    .lang-toggle {
      .lang-text {
        font-size: 12px;
        font-weight: 800;
        letter-spacing: 0.5px;
        line-height: 1;
      }
    }

    .sort-wrap {
      position: relative;

      .sort-menu {
        position: absolute;
        top: 100%;
        right: 0;
        margin-top: 4px;
        background: var(--bg-menu);
        border: 1px solid var(--border);
        border-radius: var(--radius-sm);
        box-shadow: var(--shadow-lg);
        padding: 4px 0;
        min-width: 180px;
        z-index: 50;

        .sort-item {
          padding: 7px 12px;
          font-size: 13px;
          color: var(--text);
          cursor: pointer;
          white-space: nowrap;
          &:active { background: var(--primary-light); }
          &.active { color: var(--primary); font-weight: 700; background: var(--primary-light); }
        }
      }
    }
  }

  .search-bar {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-top: 8px;
    padding: 8px 12px;
    background: var(--bg-input);
    border: 1.5px solid var(--border-input);
    border-radius: var(--radius-sm);
    transition: border-color 0.2s;

    &:focus-within { border-color: var(--primary); }

    .search-icon {
      width: 14px;
      height: 14px;
      color: var(--text-muted);
      flex-shrink: 0;
    }

    input {
      flex: 1;
      border: none;
      outline: none;
      background: transparent;
      color: var(--text);
      font-size: 13px;
      &::placeholder { color: var(--text-placeholder); }
    }

    .search-clear {
      width: 18px;
      height: 18px;
      border-radius: 50%;
      border: none;
      background: var(--border);
      color: var(--text);
      font-size: 14px;
      line-height: 1;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 0;
      &:hover { background: var(--danger); color: #fff; }
    }
  }

  .total-info {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
  }

  .total-right {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 2px;

    // 总已付 / 剩余 字号比左侧总预算稍小
    .total-label { font-size: 13px!important; }
    .wan-unit { font-size: 10px; }
  }

  .total-row {
    display: flex;
    align-items: center;
    gap: 6px;

    .total-label {
      font-size: 15px;
      font-weight: 700;
      &.budget { color: var(--text-secondary); }
      &.paid { color: var(--primary); }
      &.remaining { color: #f08d8d; }
    }

    .wan-unit {
      font-size: 11px;
      color: var(--text-muted);
      font-weight: 600;
      &.paid { color: var(--blue); }
      &.remaining { color: #f5b5b5; }
    }
  }
}

.list {
  .project-card {
    background: var(--bg-card);
    border-radius: var(--radius-md);
    padding: 12px;
    margin-bottom: 8px;
    border: 1px solid var(--border);
    box-shadow: var(--shadow-sm);
    transition: box-shadow 0.2s;

    .project-header {
      margin-bottom: 8px;

      // 当明细列表/空提示都不展示（隐藏支出记录时）→ project-header 是唯一子节点，去掉间距
      &:last-child { margin-bottom: 0; }

      .project-top-row {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 6px;

        .project-title {
          display: flex;
          align-items: center;
          gap: 6px;
          min-width: 0;

          .project-name { font-size: 15px; font-weight: 700; color: var(--text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
          .paid-tag { font-size: 10px; color: var(--success); background: var(--success-light); padding: 1px 6px; border-radius: 4px; font-weight: 700; white-space: nowrap; }
          .project-date { font-size: 11px; color: var(--text-muted); white-space: nowrap; }
        }

        .project-actions { display: flex; gap: 4px; flex-shrink: 0; }
      }

      .project-amount {
        display: flex;
        align-items: center;
        gap: 8px;
        font-size: 12px;

        .wan-tag { font-size: 10px; color: var(--primary); background: var(--primary-light); padding: 1px 6px; border-radius: 4px; font-weight: 700; }
        .amount-label { color: var(--text-muted); }
        .amount-paid { color: var(--blue); font-weight: 600; font-size: 11px; }
        .amount-remaining { color: #f08d8d; font-weight: 600; font-size: 11px; margin-left: auto; }
      }
    }

    .records-list {
      border-top: 1px solid var(--divider);
      padding-top: 6px;

      .record-item {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 5px 0;
        border-bottom: 1px dashed var(--divider);
        &:last-child { border-bottom: none; }

        .record-info {
          display: flex;
          align-items: center;
          gap: 6px;
          flex: 1;
          min-width: 0;

          .record-money { font-size: 13px; font-weight: 700; color: var(--primary); }
          .record-date { font-size: 10px; color: var(--text-muted); }
          .record-note { font-size: 10px; color: var(--text-secondary); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        }
        .record-actions { display: flex; gap: 3px; }
      }
    }

    .empty-records {
      text-align: center;
      color: var(--text-muted);
      padding: 10px;
      font-size: 12px;
      border-top: 1px solid var(--divider);
    }
  }

  .empty {
    text-align: center;
    color: var(--text-muted);
    padding: 40px 20px;
    font-size: 14px;
    .empty-bear { width: 64px; height: 64px; border-radius: 50%; object-fit: cover; margin: 0 auto 8px; display: block; }
  }
}

.checkbox-label {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 12px;
  font-size: 14px;
  color: var(--text);
  cursor: pointer;
  font-weight: 600;
  justify-content: flex-start;

  // 覆盖 .modal-content input 的全局样式（width:100% / padding / margin-bottom）
  input[type="checkbox"] {
    cursor: pointer;
    width: 16px !important;
    height: 16px;
    margin: 0 !important;
    padding: 0 !important;
    accent-color: var(--primary);
    flex-shrink: 0;
  }
}

.btn-sm {
  padding: 3px 7px;
  border-radius: 6px;
  border: none;
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.15s;

  &:disabled {
    opacity: 0.4;
    cursor: not-allowed;
    &:active { transform: none; }
  }

  &.btn-add-record { background: var(--blue-light); color: var(--blue); &:active:not(:disabled) { opacity: 0.7; } }
  &.btn-edit { background: var(--primary-light); color: var(--primary); &:active:not(:disabled) { opacity: 0.7; } }
  &.btn-delete { background: var(--danger-light); color: var(--danger); &:active:not(:disabled) { opacity: 0.7; } }
}

.fab {
  position: fixed;
  bottom: 20px;
  right: 50%;
  transform: translateX(50%);
  width: 48px;
  height: 48px;
  border-radius: var(--radius-full);
  background: var(--primary);
  color: var(--primary-text);
  border: none;
  font-size: 26px;
  font-weight: 300;
  cursor: pointer;
  box-shadow: 0 4px 14px rgba(245, 166, 35, 0.4);
  z-index: 100;
  transition: transform 0.2s;
  &:active { transform: translateX(50%) scale(0.92); }
}

.modal {
  position: fixed;
  top: 0; left: 0; right: 0; bottom: 0;
  background: var(--bg-modal-overlay);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  padding: 20px;

  .modal-content {
    background: var(--bg-modal);
    border-radius: var(--radius-lg);
    padding: 20px;
    width: 100%;
    max-width: 340px;
    box-shadow: var(--shadow-lg);
    border: 1px solid var(--border);

    h3 { margin-bottom: 16px; text-align: center; font-size: 17px; font-weight: 800; color: var(--text); }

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

    .confirm-text { text-align: center; margin-bottom: 16px; color: var(--text-secondary); font-size: 14px; line-height: 1.6; }
    .confirm-warn { color: var(--danger); font-size: 12px; }
  }

  .modal-content-sm { max-width: 280px; }

  .modal-actions {
    display: flex;
    gap: 10px;
    margin-top: 16px;

    .btn-cancel, .btn-confirm {
      flex: 1;
      padding: 10px;
      border-radius: var(--radius-sm);
      border: none;
      font-size: 14px;
      font-weight: 700;
      cursor: pointer;
      transition: all 0.15s;
      &:active { transform: scale(0.97); }
    }

    .btn-cancel {
      background: var(--bg-input);
      color: var(--text-secondary);
      border: 1px solid var(--border);
    }

    .btn-confirm {
      background: var(--primary);
      color: var(--primary-text);
      box-shadow: 0 2px 6px rgba(245, 166, 35, 0.3);
    }

    .btn-danger {
      background: var(--danger);
      box-shadow: 0 2px 6px rgba(239, 83, 80, 0.3);
    }
  }
}

/* ============================================================
   大屏适配（仅在桌面/平板生效，移动端保持不变）
   ------------------------------------------------------------
   断点：
     - ≥768px  平板：放宽容器、字体放大、项目列表两列
     - ≥1024px 小桌面：项目列表自适应多列
     - ≥1440px 大桌面：再放宽容器、字体再大一档
   ============================================================ */

@media (min-width: 768px) {
  .app {
    max-width: 880px;
    padding: 20px;
    padding-bottom: 100px;
  }

  .header {
    padding: 14px 16px;
    margin: -20px -20px 16px -20px;
    border-radius: 0 0 var(--radius-md) var(--radius-md);

    .header-top {
      margin-bottom: 10px;

      .ledger-name {
        font-size: 16px;
        gap: 6px;

        .bear-icon { width: 28px; height: 28px; }
        .book-name { max-width: 240px; }
        .arrow { font-size: 12px; }

        .menu {
          min-width: 240px;
          max-width: 320px;
          .menu-section-title { font-size: 11px; }
          .menu-item {
            font-size: 14px;
            padding: 9px 14px;
            &.action { font-size: 13px; }
            .menu-icon { width: 16px; height: 16px; }
          }
        }
      }

      .header-actions { gap: 8px; }

      .icon-btn {
        width: 38px;
        height: 38px;
        svg { width: 18px; height: 18px; }
      }

      .theme-toggle .icon-theme { width: 20px; height: 20px; }

      .sort-wrap .sort-menu {
        min-width: 220px;
        .sort-item { font-size: 14px; padding: 9px 14px; }
      }
    }

    .search-bar {
      padding: 10px 14px;
      .search-icon { width: 16px; height: 16px; }
      input { font-size: 14px; }
    }

    .total-row {
      .total-label { font-size: 17px; }
      .wan-unit { font-size: 12px; }
    }
    .total-right {
      .total-label { font-size: 14px !important; }
      .wan-unit { font-size: 11px; }
    }
  }

  .list {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 12px;

    .project-card {
      margin-bottom: 0;
      padding: 16px;

      .project-header {
        margin-bottom: 10px;
        .project-top-row {
          margin-bottom: 8px;
          .project-title {
            .project-name { font-size: 16px; }
            .paid-tag { font-size: 11px; }
            .project-date { font-size: 12px; }
          }
        }
        .project-amount {
          font-size: 13px;
          .wan-tag { font-size: 11px; }
          .amount-paid { font-size: 12px; }
          .amount-remaining { font-size: 12px; }
        }
      }

      .records-list .record-item {
        padding: 6px 0;
        .record-info {
          .record-money { font-size: 14px; }
          .record-date { font-size: 11px; }
          .record-note { font-size: 11px; }
        }
      }

      .empty-records { font-size: 13px; padding: 12px; }
    }

    // 空态横跨两列
    .empty {
      grid-column: 1 / -1;
      padding: 60px 20px;
      .empty-bear { width: 80px; height: 80px; }
    }
  }

  .btn-sm {
    padding: 4px 9px;
    font-size: 12px;
    border-radius: 7px;
  }

  .fab {
    width: 56px;
    height: 56px;
    font-size: 30px;
    bottom: 28px;
  }
}

@media (min-width: 1024px) {
  .app {
    max-width: 1080px;
  }

  .list {
    // 自适应：每张卡至少 320px 宽，能放几张放几张
    grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
    gap: 14px;
  }
}

@media (min-width: 1440px) {
  .app {
    max-width: 1320px;
    padding: 24px;
    padding-bottom: 120px;
  }

  .header {
    margin: -24px -24px 20px -24px;
    padding: 16px 20px;

    .header-top {
      .ledger-name {
        font-size: 17px;
        .bear-icon { width: 32px; height: 32px; }
      }
      .icon-btn {
        width: 42px;
        height: 42px;
        svg { width: 20px; height: 20px; }
      }
      .theme-toggle .icon-theme { width: 22px; height: 22px; }
    }

    .total-row {
      .total-label { font-size: 19px; }
      .wan-unit { font-size: 13px; }
    }
    .total-right {
      .total-label { font-size: 15px !important; }
      .wan-unit { font-size: 12px; }
    }
  }

  .list {
    grid-template-columns: repeat(auto-fill, minmax(360px, 1fr));
    gap: 16px;
  }
}
</style>
