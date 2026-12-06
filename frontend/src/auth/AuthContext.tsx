import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { getStoredToken, setStoredToken } from '../api/client';
import { authApi } from '../features/auth/api/authApi';
import type { LoginDto, RegisterDto } from '../features/auth/types/auth.types';

export type UserRole = 'Guest' | 'User' | 'Admin';

interface AuthState {
    token: string | null;
    role: UserRole;
    userId: number | null;
    username: string | null;
}

interface AuthContextValue extends AuthState {
    isAuthenticated: boolean;
    isAdmin: boolean;
    setToken: (token: string | null) => void;
    login: (dto: LoginDto) => Promise<void>;
    register: (dto: RegisterDto) => Promise<void>;
    logout: () => void;
}

function parseJwt(token: string | null): Omit<AuthState, 'token'> {
    if (!token) {
        return { role: 'Guest', userId: null, username: null };
    }

    try {
        const payloadBase64 = token.split('.')[1];
        const normalized = payloadBase64.replace(/-/g, '+').replace(/_/g, '/');
        const json = JSON.parse(atob(normalized)) as Record<string, unknown>;

        const rawRole =
            json['http://schemas.microsoft.com/ws/2008/06/identity/claims/role'] ??
            json['role'];
        const rawId =
            json['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier'] ??
            json['nameid'] ??
            json['sub'];
        const rawName =
            json['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name'] ??
            json['unique_name'] ??
            json['name'];

        const role: UserRole =
            rawRole === 'Admin' ? 'Admin' : rawRole === 'User' ? 'User' : 'User';

        return {
            role,
            userId: rawId ? Number(rawId) : null,
            username: rawName ? String(rawName) : null,
        };
    } catch {
        return { role: 'User', userId: null, username: null };
    }
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
    const [token, setTokenState] = useState<string | null>(() => getStoredToken());

    const setToken = useCallback((newToken: string | null) => {
        setStoredToken(newToken);
        setTokenState(newToken);
    }, []);

    const login = useCallback(
        async (dto: LoginDto) => {
            const response = await authApi.login(dto);
            setToken(response.token);
        },
        [setToken]
    );

    const register = useCallback(
        async (dto: RegisterDto) => {
            const response = await authApi.register(dto);
            setToken(response.token);
        },
        [setToken]
    );

    const logout = useCallback(() => setToken(null), [setToken]);

    const value = useMemo<AuthContextValue>(() => {
        const parsed = parseJwt(token);
        return {
            token,
            ...parsed,
            isAuthenticated: Boolean(token),
            isAdmin: parsed.role === 'Admin',
            setToken,
            login,
            register,
            logout,
        };
    }, [token, setToken, login, register, logout]);

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
    const ctx = useContext(AuthContext);
    if (!ctx) {
        throw new Error('useAuth трябва да се използва вътре в AuthProvider.');
    }
    return ctx;
}