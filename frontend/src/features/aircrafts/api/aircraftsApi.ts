import { apiRequest } from '../../../api/client';
import { API_ROUTES } from '../../../api/routes';
import type { PagedResult } from '../../../types/api.types';
import type {
    Aircraft,
    AircraftCreateDto,
    AircraftQueryParams,
    AircraftUpdateDto,
} from '../types/aircraft.types';

export const aircraftsApi = {
    getAll: async (params: AircraftQueryParams = {}): Promise<PagedResult<Aircraft> | Aircraft[]> => {
        return apiRequest<PagedResult<Aircraft> | Aircraft[]>(API_ROUTES.AIRCRAFTS, {
            method: 'GET',
            query: {
                pageNumber: params.pageNumber,
                pageSize: params.pageSize,
                search: params.search,
                isAirWorthy: params.isAirWorthy,
            },
        });
    },

    getById: (id: number): Promise<Aircraft> => {
        return apiRequest<Aircraft>(`${API_ROUTES.AIRCRAFTS}/${id}`, {
            method: 'GET',
        });
    },

    create: (dto: AircraftCreateDto): Promise<Aircraft> => {
        return apiRequest<Aircraft>(API_ROUTES.AIRCRAFTS, {
            method: 'POST',
            body: dto,
        });
    },

    update: (id: number, dto: AircraftUpdateDto): Promise<Aircraft> => {
        return apiRequest<Aircraft>(`${API_ROUTES.AIRCRAFTS}/${id}`, {
            method: 'PATCH',
            body: dto,
        });
    },

    remove: (id: number): Promise<void> => {
        return apiRequest<void>(`${API_ROUTES.AIRCRAFTS}/${id}`, {
            method: 'DELETE',
        });
    },
};