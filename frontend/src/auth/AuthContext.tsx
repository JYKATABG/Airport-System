import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import { getStoredToken, setStoredToken } from '../api/client';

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

    const setToken = (newToken: string | null) => {
        setStoredToken(newToken);
        setTokenState(newToken);
    };

    const logout = () => setToken(null);

    const value = useMemo<AuthContextValue>(() => {
        const parsed = parseJwt(token);
        return {
            token,
            ...parsed,
            isAuthenticated: Boolean(token),
            isAdmin: parsed.role === 'Admin',
            setToken,
            logout,
        };
    }, [token]);

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
    const ctx = useContext(AuthContext);
    if (!ctx) {
        throw new Error('useAuth трябва да се използва вътре в AuthProvider.');
    }
    return ctx;
}