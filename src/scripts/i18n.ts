/*
 * 轻量 i18n（无需依赖 vue-i18n）
 *   - 默认中文，localStorage 持久化
 *   - t(key, vars?) 用 {var} 占位符插值
 *   - locale 是 ref，所有引用它的 computed/template 自动响应
 */
import { ref, computed } from 'vue';

export type Lang = 'zh' | 'en';

const LANG_KEY = 'ledger-lang';

function detectBrowserLang (): Lang {
    // 优先 navigator.languages，再 navigator.language
    const langs = (navigator.languages && navigator.languages.length
        ? navigator.languages
        : [navigator.language || 'zh']) as string[];
    for (const raw of langs) {
        const l = (raw || '').toLowerCase();
        if (l.startsWith('zh')) return 'zh';
        if (l.startsWith('en')) return 'en';
    }
    return 'zh';
}

function getInitialLang (): Lang {
    const saved = localStorage.getItem(LANG_KEY);
    if (saved === 'zh' || saved === 'en') return saved;
    return detectBrowserLang();
}

export const locale = ref<Lang>(getInitialLang());

export function setLocale (l: Lang) {
    locale.value = l;
    localStorage.setItem(LANG_KEY, l);
    document.documentElement.setAttribute('lang', l === 'zh' ? 'zh-CN' : 'en');
    // 同步浏览器 tab 标题
    document.title = l === 'zh' ? '小熊记账' : 'Bear Ledger';
}

export function toggleLocale () {
    setLocale(locale.value === 'zh' ? 'en' : 'zh');
}

setLocale(locale.value); // 初始化 html lang

const messages: Record<Lang, Record<string, string>> = {
    zh: {
        // ============ 通用 ============
        appName: '小熊记账',
        cancel: '取消',
        confirm: '确认',
        save: '保存',
        create: '创建',
        delete: '删除',
        edit: '编辑',
        loading: '加载中...',
        confirmDelete: '确认删除',

        // ============ 头部 / 菜单 ============
        sectionBooks: '账单',
        sectionAccount: '账号',
        newBook: '新建账单',
        renameBook: '重命名当前账单',
        deleteBook: '删除当前账单',
        logout: '退出登录',
        defaultBookSuffix: '的账单',

        // 图标按钮 title
        hideRecords: '隐藏支出记录',
        showRecords: '显示支出记录',
        search: '搜索',
        searchPlaceholder: '搜索项目名称或支出备注',
        clear: '清空',
        switchDark: '切换暗色',
        switchLight: '切换亮色',
        sortTitle: '排序：{label}',

        // 导出
        exportTitle: '导出全部账单',
        exportNoBooks: '没有可导出的账单',
        exportEmpty: '该账单暂无项目',
        exportColProject: '项目名称',
        exportColBudget: '预算',
        exportColPaid: '已付',
        exportColLeft: '剩余',
        exportColProjectDate: '项目日期',
        exportColExpense: '支出金额',
        exportColExpenseDate: '支出日期',
        exportColNote: '备注',

        // 排序选项
        sortTimeAsc: '时间 ↑（旧 → 新）',
        sortTimeDesc: '时间 ↓（新 → 旧）',
        sortBudgetAsc: '预算 ↑（低 → 高）',
        sortBudgetDesc: '预算 ↓（高 → 低）',

        // 总额
        totalBudget: '总',
        totalPaid: '已付',
        totalRemaining: '余',
        wanUnit: '万',

        // 项目卡
        paidOff: '已付清',
        addRecordShort: '+支出',
        budgetLabel: '预算',
        emptyRecords: '暂无支出记录',
        emptyProjects: '暂无项目，点击下方按钮添加',
        emptySearch: '没有匹配「{keyword}」的项目',

        // 项目表单
        projectNamePh: '项目名称',
        totalMoneyPh: '总预算金额(可选)',
        paidMoneyPh: '已付金额(可选)',
        initialNotePh: '初始付款备注',
        initialNoteDefault: '初始付款',
        isPaidLabel: '已付清',
        datePh: '日期',
        recordMoneyPh: '支出金额',
        recordNotePh: '备注(可选)',
        bookNamePh: '账单名称',

        // 模态框标题
        addProject: '添加项目',
        editProject: '编辑项目',
        addRecord: '添加支出记录',
        editRecord: '编辑支出记录',

        // 确认提示
        confirmDeleteProject: '确定要删除这个项目吗？',
        confirmDeleteRecord: '确定要删除这条支出记录吗？',
        confirmDeleteBook: '确定要删除账单「{name}」吗？',
        deleteBookWarn: '该账单下的所有项目和支出记录都会被永久删除。',

        // alert
        alertProjectName: '请填写项目名称',
        alertMoney: '请填写金额',
        alertBookName: '请填写账单名称',
        alertKeepOneBook: '至少保留一个账单',
        alertCreateFail: '创建失败',
        alertRenameFail: '重命名失败',
        alertDeleteFail: '删除失败',

        // 登录页
        nicknamePh: '昵称',
        passwordPh: '密码',
        vcodePh: '验证码',
        vcodeRefreshTitle: '点击刷新',
        loggingIn: '登录中...',
        loginBtn: '登 录',
        noAccount: '还没有账号？',
        toRegister: '注册账号',
        loginFail: '登录失败',
        vcodeLoadFail: '验证码加载失败',
        alertNicknamePassword: '请填写昵称和密码',
        alertVcode: '请输入验证码',

        // 注册页
        registerTitle: '注册账号',
        registerWarn: '⚠️ 请牢记账号信息，忘记后无法登录',
        emailPh: '邮箱',
        nicknameForLoginPh: '昵称（用于登录）',
        confirmPasswordPh: '确认密码',
        emailCodePh: '邮箱验证码',
        sendCode: '获取验证码',
        sendingCode: '发送中',
        registering: '注册中...',
        haveAccount: '已有账号？',
        toLogin: '去登录',
        registerFail: '注册失败',
        emailCodeSendFail: '验证码发送失败',
        alertEmail: '请填写邮箱',
        alertNickname: '请填写昵称',
        alertPassword: '请填写密码',
        alertPasswordMismatch: '两次密码不一致',
        alertEmailCode: '请输入邮箱验证码',
        alertEmailFirst: '请先填写邮箱',
    },
    en: {
        appName: 'Bear Ledger',
        cancel: 'Cancel',
        confirm: 'Confirm',
        save: 'Save',
        create: 'Create',
        delete: 'Delete',
        edit: 'Edit',
        loading: 'Loading...',
        confirmDelete: 'Confirm Delete',

        sectionBooks: 'Books',
        sectionAccount: 'Account',
        newBook: 'New Book',
        renameBook: 'Rename Current Book',
        deleteBook: 'Delete Current Book',
        logout: 'Log Out',
        defaultBookSuffix: '\'s Book',

        hideRecords: 'Hide expenses',
        showRecords: 'Show expenses',
        search: 'Search',
        searchPlaceholder: 'Search project name or note',
        clear: 'Clear',
        switchDark: 'Switch to dark',
        switchLight: 'Switch to light',
        sortTitle: 'Sort: {label}',

        // Export
        exportTitle: 'Export all books',
        exportNoBooks: 'No books to export',
        exportEmpty: 'This book has no projects yet',
        exportColProject: 'Project',
        exportColBudget: 'Budget',
        exportColPaid: 'Paid',
        exportColLeft: 'Left',
        exportColProjectDate: 'Project Date',
        exportColExpense: 'Expense',
        exportColExpenseDate: 'Expense Date',
        exportColNote: 'Note',

        sortTimeAsc: 'Time ↑ (Old → New)',
        sortTimeDesc: 'Time ↓ (New → Old)',
        sortBudgetAsc: 'Budget ↑ (Low → High)',
        sortBudgetDesc: 'Budget ↓ (High → Low)',

        totalBudget: 'Total',
        totalPaid: 'Paid',
        totalRemaining: 'Left',
        wanUnit: 'k',

        paidOff: 'Paid Off',
        addRecordShort: '+Expense',
        budgetLabel: 'Budget',
        emptyRecords: 'No expense records yet',
        emptyProjects: 'No projects yet — tap the button below to add one',
        emptySearch: 'No projects match "{keyword}"',

        projectNamePh: 'Project name',
        totalMoneyPh: 'Total budget (optional)',
        paidMoneyPh: 'Amount paid (optional)',
        initialNotePh: 'Initial payment note',
        initialNoteDefault: 'Initial payment',
        isPaidLabel: 'Paid off',
        datePh: 'Date',
        recordMoneyPh: 'Amount',
        recordNotePh: 'Note (optional)',
        bookNamePh: 'Book name',

        addProject: 'Add Project',
        editProject: 'Edit Project',
        addRecord: 'Add Expense',
        editRecord: 'Edit Expense',

        confirmDeleteProject: 'Are you sure you want to delete this project?',
        confirmDeleteRecord: 'Are you sure you want to delete this expense record?',
        confirmDeleteBook: 'Are you sure you want to delete the book "{name}"?',
        deleteBookWarn: 'All projects and records in this book will be permanently deleted.',

        alertProjectName: 'Please enter a project name',
        alertMoney: 'Please enter an amount',
        alertBookName: 'Please enter a book name',
        alertKeepOneBook: 'At least one book must be kept',
        alertCreateFail: 'Create failed',
        alertRenameFail: 'Rename failed',
        alertDeleteFail: 'Delete failed',

        nicknamePh: 'Nickname',
        passwordPh: 'Password',
        vcodePh: 'Captcha',
        vcodeRefreshTitle: 'Click to refresh',
        loggingIn: 'Signing in...',
        loginBtn: 'Sign In',
        noAccount: 'No account yet?',
        toRegister: 'Sign up',
        loginFail: 'Sign in failed',
        vcodeLoadFail: 'Captcha load failed',
        alertNicknamePassword: 'Please enter your nickname and password',
        alertVcode: 'Please enter the captcha',

        registerTitle: 'Create Account',
        registerWarn: '⚠️ Please remember your account info — recovery is not possible',
        emailPh: 'Email',
        nicknameForLoginPh: 'Nickname (used for sign in)',
        confirmPasswordPh: 'Confirm password',
        emailCodePh: 'Email code',
        sendCode: 'Get Code',
        sendingCode: 'Sending',
        registering: 'Registering...',
        haveAccount: 'Already have an account?',
        toLogin: 'Sign in',
        registerFail: 'Registration failed',
        emailCodeSendFail: 'Failed to send email code',
        alertEmail: 'Please enter your email',
        alertNickname: 'Please enter a nickname',
        alertPassword: 'Please enter a password',
        alertPasswordMismatch: 'Passwords do not match',
        alertEmailCode: 'Please enter the email code',
        alertEmailFirst: 'Please enter your email first',
    },
};

export function t (key: string, vars?: Record<string, string | number>): string {
    let s = messages[locale.value][key] ?? messages.zh[key] ?? key;
    if (vars) {
        for (const k in vars) {
            s = s.replace(new RegExp(`\\{${k}\\}`, 'g'), String(vars[k]));
        }
    }
    return s;
}

/** 模板里使用 ct.xxx 写法（响应式），等同于 t('xxx') 但更直观 */
export const ct = computed(() => {
    const dict = messages[locale.value];
    return new Proxy({} as Record<string, string>, {
        get: (_t, key: string) => dict[key] ?? messages.zh[key] ?? key,
    });
});
