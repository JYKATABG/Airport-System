import { apiRequest } from '../../../api/client';
import { API_ROUTES } from '../../../api/routes';
import type { AuthResponseDto, LoginDto, RegisterDto } from '../types/auth.types';

export const authApi = {
    login: (dto: LoginDto): Promise<AuthResponseDto> => {
        return apiRequest<AuthResponseDto>(API_ROUTES.AUTH_LOGIN, {
            method: 'POST',
            body: dto,
        });
    },

    register: (dto: RegisterDto): Promise<AuthResponseDto> => {
        return apiRequest<AuthResponseDto>(API_ROUTES.AUTH_REGISTER, {
            method: 'POST',
            body: dto,
        });
    },
};