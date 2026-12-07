import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useState,
    type ReactNode,
} from 'react';
import { getStoredToken, setStoredToken } from '../api/client';
import { authApi } from '../features/auth/api/authApi';
import type { LoginDto, RegisterDto } from '../features/auth/types/auth.types';
import { fetchCurrentUserProfile, updateCurrentUserProfile } from '../api/profileapi';
import type { UserProfileUpdateDto } from '../pages/UserProfile';

export type UserRole = 'Guest' | 'User' | 'Admin';

export interface AuthUserProfile {
    id: number;
    username: string;
    email: string;
    role: string;
    fullName?: string | null;
    profilePicture?: string | null;
    address?: string | null;
    phoneNumber?: string | null;
}

interface AuthState {
    token: string | null;
    role: UserRole;
    userId: number | null;
    username: string | null;
}

interface AuthContextValue extends AuthState {
    user: AuthUserProfile | null;
    isAuthenticated: boolean;
    isAdmin: boolean;
    setToken: (token: string | null) => void;
    login: (dto: LoginDto) => Promise<void>;
    register: (dto: RegisterDto) => Promise<void>;
    logout: () => void;
    refreshProfile: () => Promise<void>;
    updateProfile: (dto: UserProfileUpdateDto) => Promise<void>;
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

        const resolvedName = Array.isArray(rawName)
            ? String(rawName[0] ?? '')
            : rawName
                ? String(rawName)
                : null;

        return {
            role,
            userId: rawId ? Number(rawId) : null,
            username: resolvedName || null,
        };
    } catch {
        return { role: 'User', userId: null, username: null };
    }
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
    const [token, setTokenState] = useState<string | null>(() => getStoredToken());
    const [user, setUser] = useState<AuthUserProfile | null>(null);

    const setToken = useCallback((newToken: string | null) => {
        setStoredToken(newToken);
        setTokenState(newToken);
        if (!newToken) {
            setUser(null);
        }
    }, []);

    const refreshProfile = useCallback(async () => {
        const currentToken = getStoredToken();
        if (!currentToken) {
            setUser(null);
            return;
        }

        try {
            const profile = await fetchCurrentUserProfile(currentToken);
            setUser(profile);
        } catch {
            // Ако GET /profile още не е добавен или върне грешка, оставяме JWT данните
        }
    }, []);

    useEffect(() => {
        void refreshProfile();
    }, [token, refreshProfile]);

    const login = useCallback(
        async (dto: LoginDto) => {
            const response = await authApi.login(dto);
            setToken(response.token);
            await refreshProfile();
        },
        [setToken, refreshProfile]
    );

    const register = useCallback(
        async (dto: RegisterDto) => {
            const response = await authApi.register(dto);
            setToken(response.token);
            await refreshProfile();
        },
        [setToken, refreshProfile]
    );

    const updateProfile = useCallback(
        async (dto: UserProfileUpdateDto) => {
            const updated = await updateCurrentUserProfile(dto, token);
            setUser((prev) => ({
                id: updated.id ?? prev?.id ?? 0,
                username: updated.username ?? prev?.username ?? '',
                email: updated.email ?? prev?.email ?? '',
                role: updated.role ?? prev?.role ?? 'User',
                fullName: updated.fullName ?? dto.fullName,
                profilePicture: updated.profilePicture ?? dto.profilePicture,
                address: updated.address ?? dto.address,
                phoneNumber: updated.phoneNumber ?? dto.phoneNumber,
            }));
        },
        [token]
    );

    const logout = useCallback(() => setToken(null), [setToken]);

    const value = useMemo<AuthContextValue>(() => {
        const parsed = parseJwt(token);
        const effectiveUser: AuthUserProfile | null =
            user ??
            (token
                ? {
                    id: parsed.userId ?? 0,
                    username: parsed.username ?? '',
                    email: '',
                    role: parsed.role === 'Guest' ? 'User' : parsed.role,
                }
                : null);

        return {
            token,
            ...parsed,
            user: effectiveUser,
            isAuthenticated: Boolean(token),
            isAdmin: parsed.role === 'Admin' || effectiveUser?.role === 'Admin',
            setToken,
            login,
            register,
            logout,
            refreshProfile,
            updateProfile,
        };
    }, [token, user, setToken, login, register, logout, refreshProfile, updateProfile]);

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
    const ctx = useContext(AuthContext);
    if (!ctx) {
        throw new Error('useAuth трябва да се използва вътре в AuthProvider.');
    }
    return ctx;
}