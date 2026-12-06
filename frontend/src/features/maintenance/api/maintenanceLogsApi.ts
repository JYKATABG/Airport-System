import { apiRequest } from '../../../api/client';
import { API_ROUTES } from '../../../api/routes';
import type {
    MaintenanceLog,
    MaintenanceLogCreateDto,
    MaintenanceLogQueryParams,
    MaintenanceLogUpdateDto,
} from '../types/maintenanceLog.types';

export const maintenanceLogsApi = {
    getAll: (params: MaintenanceLogQueryParams = {}): Promise<MaintenanceLog[]> => {
        return apiRequest<MaintenanceLog[]>(API_ROUTES.MAINTENANCE_LOGS, {
            method: 'GET',
            query: {
                technicianName: params.technicianName?.trim() || undefined,
                workDescription: params.workDescription?.trim() || undefined,
                aircraftId: params.aircraftId,
                isCriticalRepair: params.criticalOnly ? true : undefined,
            },
        });
    },

    getById: (id: number): Promise<MaintenanceLog> => {
        return apiRequest<MaintenanceLog>(`${API_ROUTES.MAINTENANCE_LOGS}/${id}`, {
            method: 'GET',
        });
    },

    create: (dto: MaintenanceLogCreateDto): Promise<MaintenanceLog> => {
        return apiRequest<MaintenanceLog>(API_ROUTES.MAINTENANCE_LOGS, {
            method: 'POST',
            body: dto,
        });
    },

    update: (id: number, dto: MaintenanceLogUpdateDto): Promise<MaintenanceLog> => {
        return apiRequest<MaintenanceLog>(`${API_ROUTES.MAINTENANCE_LOGS}/${id}`, {
            method: 'PATCH',
            body: dto,
        });
    },

    remove: (id: number): Promise<void> => {
        return apiRequest<void>(`${API_ROUTES.MAINTENANCE_LOGS}/${id}`, {
            method: 'DELETE',
        });
    },
};