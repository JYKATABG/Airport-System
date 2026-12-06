import { ApiError } from '../types/api.types';

const BASE_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:5000';
const TOKEN_STORAGE_KEY = 'airport_jwt_token';

export function getStoredToken(): string | null {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setStoredToken(token: string | null): void {
    if (token) {
        localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
        localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
}

interface RequestOptions extends Omit<RequestInit, 'body'> {
    body?: unknown;
    query?: Record<string, string | number | boolean | undefined | null>;
}

function buildUrl(path: string, query?: RequestOptions['query']): string {
    const url = new URL(path, BASE_URL);
    if (query) {
        Object.entries(query).forEach(([key, value]) => {
            if (value !== undefined && value !== null && value !== '') {
                url.searchParams.set(key, String(value));
            }
        });
    }
    return url.toString();
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
    const { body, query, headers, ...rest } = options;
    const token = getStoredToken();

    const requestHeaders: Record<string, string> = {
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(headers as Record<string, string>),
    };

    const response = await fetch(buildUrl(path, query), {
        ...rest,
        headers: requestHeaders,
        body: body !== undefined ? JSON.stringify(body) : undefined,
    });

    if (response.status === 204) {
        return undefined as T;
    }

    const contentType = response.headers.get('content-type') ?? '';
    const data = contentType.includes('application/json')
        ? await response.json().catch(() => null)
        : await response.text().catch(() => '');

    if (!response.ok) {
        const message =
            (typeof data === 'object' && data !== null && 'message' in data && String((data as { message: unknown }).message)) ||
            (typeof data === 'object' && data !== null && 'title' in data && String((data as { title: unknown }).title)) ||
            `HTTP ${response.status} (${response.statusText})`;

        throw new ApiError(response.status, message, data);
    }

    return data as T;
}