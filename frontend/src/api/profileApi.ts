import { getStoredToken } from './client';
import type { UserProfileUpdateDto } from '../pages/UserProfile';

export interface UserProfileResponse {
    id: number;
    username: string;
    email: string;
    role: string;
    fullName?: string | null;
    profilePicture?: string | null;
    address?: string | null;
    phoneNumber?: string | null;
}

const API_BASE_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:5027';

export async function fetchCurrentUserProfile(
    token?: string | null
): Promise<UserProfileResponse> {
    const authToken = token ?? getStoredToken();

    const response = await fetch(`${API_BASE_URL}/api/Account/profile`, {
        method: 'GET',
        headers: {
            ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        },
    });

    if (!response.ok) {
        const errorText = await response.text();
        throw new Error(errorText || `HTTP ${response.status}`);
    }

    return response.json();
}

export async function updateCurrentUserProfile(
    dto: UserProfileUpdateDto,
    token?: string | null
): Promise<UserProfileResponse> {
    const authToken = token ?? getStoredToken();

    const response = await fetch(`${API_BASE_URL}/api/Account/profile`, {
        method: 'PUT',
        headers: {
            'Content-Type': 'application/json',
            ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        },
        body: JSON.stringify(dto),
    });

    if (!response.ok) {
        const errorText = await response.text();
        throw new Error(errorText || `HTTP ${response.status}`);
    }

    return response.json();
}