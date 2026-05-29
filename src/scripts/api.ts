/*
 * @Description: API 请求封装
 *
 * 兼容两套响应格式：
 *   1. ledger 业务接口（旧 sener 风格）：{ success, data, msg, code }
 *   2. user / util 模块（fastify 通用风格）：{ code: 0, message, data }
 *      —— 此处统一桥接为前端期望的 { success, data, msg } 结构
 */
import { token, clearAuth } from './auth';

export const API_BASE = '/api-ai';

export interface IResponse<T = any> {
    success: boolean;
    data: T;
    msg?: string;
    code?: number;
}

function normalize<T> (raw: any): IResponse<T> {
    if (raw && typeof raw === 'object') {
        // 已经是 { success, ... } 结构
        if (typeof raw.success === 'boolean') {
            return {
                success: raw.success,
                data: raw.data,
                msg: raw.msg,
                code: raw.code,
            };
        }
        // user/util 通用结构 { code: 0, message, data }
        if (typeof raw.code === 'number') {
            return {
                success: raw.code === 0,
                data: raw.data,
                msg: raw.message,
                code: raw.code,
            };
        }
    }
    return { success: false, data: null as any, msg: '响应格式异常' };
}

async function request<T = any> (url: string, options: RequestInit = {}): Promise<IResponse<T>> {
    const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        ...(options.headers as any || {}),
    };
    if (token.value) {
        headers.Authorization = `Bearer ${token.value}`;
    }
    try {
        const res = await fetch(`${API_BASE}${url}`, { ...options, headers });
        const raw = await res.json();
        const data = normalize<T>(raw);
        if (res.status === 401 || data.code === 401) {
            clearAuth();
            return { success: false, data: null as any, msg: '登录已过期，请重新登录' };
        }
        return data;
    } catch (e: any) {
        return { success: false, data: null as any, msg: e?.message || '网络错误' };
    }
}

export const api = {
    get: <T = any>(url: string) => request<T>(url, { method: 'GET' }),
    post: <T = any>(url: string, body?: any) => request<T>(url, {
        method: 'POST',
        body: body ? JSON.stringify(body) : undefined,
    }),
};
