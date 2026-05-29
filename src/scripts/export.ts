/*
 * 导出所有账单为 xlsx：每个账单一个 sheet
 *
 * Sheet 设计（保证可读性）：
 *   Row 1：账单名（合并单元格作为大标题）
 *   Row 2：汇总（总预算 / 已付 / 剩余）
 *   Row 3：空行
 *   Row 4：列头
 *   Row 5+：数据行（按项目分组，第一行带项目信息，后续记录留空以视觉分组）
 */
import * as XLSX from 'xlsx';
import { api } from './api';
import { t } from './i18n';
import type { ILedgerBook } from './auth';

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

/** sheet 名约束：≤31 字符，不能含 \\ / ? * [ ] : */
function safeSheetName (name: string, fallback: string): string {
    const cleaned = (name || '').replace(/[\\/?*[\]:]/g, '_').slice(0, 31).trim();
    return cleaned || fallback;
}

/** 设置某个单元格的样式（粗体 / 文字色 / 背景） */
function setCellStyle (ws: XLSX.WorkSheet, addr: string, style: any) {
    if (!ws[addr]) return;
    ws[addr].s = style;
}

export async function exportAllBooksToXlsx (books: ILedgerBook[]): Promise<void> {
    if (!books || books.length === 0) {
        alert(t('exportNoBooks'));
        return;
    }

    const wb = XLSX.utils.book_new();
    const usedSheetNames = new Set<string>();

    for (let i = 0; i < books.length; i++) {
        const book = books[i];
        const res = await api.get<IProject[]>(`/api/ledger/list?bookId=${encodeURIComponent(book.id)}`);
        if (!res.success) continue;
        const projects = res.data || [];

        // 汇总
        const totalBudget = projects.reduce((s, p) => {
            const paid = p.records.reduce((s2, r) => s2 + r.money, 0);
            return s + (p.totalMoney > 0 ? p.totalMoney : paid);
        }, 0);
        const totalPaid = projects.reduce(
            (s, p) => s + p.records.reduce((s2, r) => s2 + r.money, 0), 0,
        );
        const totalRemaining = Math.max(0, totalBudget - totalPaid);

        // 列头：项目名/预算/已付/剩余/日期 | 支出金额/支出日期/备注
        const headers = [
            t('exportColProject'),
            t('exportColBudget'),
            t('exportColPaid'),
            t('exportColLeft'),
            t('exportColProjectDate'),
            t('exportColExpense'),
            t('exportColExpenseDate'),
            t('exportColNote'),
        ];

        const rows: any[][] = [];
        rows.push([book.name]);
        rows.push([
            t('totalBudget'), totalBudget,
            t('totalPaid'), totalPaid,
            t('totalRemaining'), totalRemaining,
        ]);
        rows.push([]);
        rows.push(headers);

        for (const p of projects) {
            const paid = p.records.reduce((s, r) => s + r.money, 0);
            const left = p.totalMoney > 0 ? Math.max(0, p.totalMoney - paid) : 0;

            if (p.records.length === 0) {
                rows.push([p.content, p.totalMoney || '', paid, left || '', p.date, '', '', '']);
            } else {
                p.records.forEach((r, idx) => {
                    if (idx === 0) {
                        rows.push([
                            p.content,
                            p.totalMoney || '',
                            paid,
                            left || '',
                            p.date,
                            r.money,
                            r.date,
                            r.note || '',
                        ]);
                    } else {
                        rows.push(['', '', '', '', '', r.money, r.date, r.note || '']);
                    }
                });
            }
        }

        // 项目无数据时给个友好提示
        if (projects.length === 0) {
            rows.push([t('exportEmpty')]);
        }

        const ws = XLSX.utils.aoa_to_sheet(rows);

        // 列宽
        ws['!cols'] = [
            { wch: 28 }, // 项目名
            { wch: 14 }, // 预算
            { wch: 14 }, // 已付
            { wch: 14 }, // 剩余
            { wch: 14 }, // 项目日期
            { wch: 14 }, // 支出金额
            { wch: 14 }, // 支出日期
            { wch: 28 }, // 备注
        ];

        // 合并：标题行跨 8 列；汇总行各标签+数值成对显示
        ws['!merges'] = [
            { s: { r: 0, c: 0 }, e: { r: 0, c: 7 } }, // 账单名标题
        ];

        // 行高
        ws['!rows'] = [
            { hpt: 28 }, // 标题行加高
            { hpt: 22 }, // 汇总行
            {},
            { hpt: 22 }, // 列头
        ];

        // 简单样式（部分 xlsx 解析器忽略，但 Excel/Numbers/WPS 一般支持）
        setCellStyle(ws, 'A1', {
            font: { bold: true, sz: 16, color: { rgb: 'F5A623' } },
            alignment: { horizontal: 'center', vertical: 'center' },
        });
        ['A2', 'C2', 'E2'].forEach(a => setCellStyle(ws, a, {
            font: { bold: true, color: { rgb: '8B7355' } },
        }));
        ['B2', 'D2', 'F2'].forEach(a => setCellStyle(ws, a, {
            font: { bold: true, color: { rgb: 'F5A623' } },
        }));
        for (let c = 0; c < headers.length; c++) {
            const addr = XLSX.utils.encode_cell({ r: 3, c });
            setCellStyle(ws, addr, {
                font: { bold: true, color: { rgb: 'FFFFFF' } },
                fill: { fgColor: { rgb: 'F5A623' } },
                alignment: { horizontal: 'center' },
            });
        }

        // sheet 名（避免重名）
        let name = safeSheetName(book.name, `Book ${i + 1}`);
        let counter = 2;
        const original = name;
        while (usedSheetNames.has(name)) {
            const suffix = ` (${counter})`;
            name = safeSheetName(original.slice(0, 31 - suffix.length) + suffix, `Book ${i + 1}`);
            counter++;
        }
        usedSheetNames.add(name);

        XLSX.utils.book_append_sheet(wb, ws, name);
    }

    if (wb.SheetNames.length === 0) {
        alert(t('exportNoBooks'));
        return;
    }

    const ts = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    const stamp = `${ts.getFullYear()}${pad(ts.getMonth() + 1)}${pad(ts.getDate())}`;
    const filename = `ledger-${stamp}.xlsx`;

    XLSX.writeFile(wb, filename);
}
