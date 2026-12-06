export interface Aircraft {
    id: number;
    registrationNumber: string;
    modelName: string;
    totalFlightHours: number;
    manufactureYear: number;
    lastInspectionDate: string;
    isAirWorthy: boolean;
    userId?: number;
}

export interface AircraftCreateDto {
    registrationNumber: string;
    modelName: string;
    totalFlightHours: number;
    manufactureYear: number;
    lastInspectionDate: string;
    isAirWorthy: boolean;
}

export interface AircraftUpdateDto {
    registrationNumber?: string;
    modelName?: string;
    totalFlightHours?: number;
    manufactureYear?: number;
    lastInspectionDate?: string;
    isAirWorthy?: boolean;
}

export interface AircraftQueryParams {
    pageNumber?: number;
    pageSize?: number;
    search?: string;
    isAirWorthy?: boolean;
}