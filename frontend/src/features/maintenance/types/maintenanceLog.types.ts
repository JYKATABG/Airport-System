export interface MaintenanceLog {
    id: number;
    aircraftId: number;
    aircraftRegistrationNumber?: string;
    aircraftModelName?: string;
    technicianName: string;
    workDescription: string;
    costUsd: number;
    loggedAt: string;
    isCriticalRepair: boolean;
}

export interface MaintenanceLogCreateDto {
    aircraftId: number;
    technicianName: string;
    workDescription: string;
    costUsd: number;
    loggedAt: string;
    isCriticalRepair: boolean;
}

export interface MaintenanceLogUpdateDto {
    aircraftId?: number;
    technicianName?: string;
    workDescription?: string;
    costUsd?: number;
    loggedAt?: string;
    isCriticalRepair?: boolean;
}

export type MaintenanceLogSortBy =
    | 'loggedAt'
    | 'costUsd'
    | 'technicianName'
    | 'aircraftId';

export type SortDirection = 'asc' | 'desc';

export interface MaintenanceLogQueryParams {
    technicianName?: string;
    workDescription?: string;
    aircraftId?: number;
    criticalOnly?: boolean;
    sortBy?: MaintenanceLogSortBy;
    sortDirection?: SortDirection;
}