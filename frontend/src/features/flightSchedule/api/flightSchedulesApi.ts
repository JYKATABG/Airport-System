import { apiRequest } from '../../../api/client';
import { API_ROUTES } from '../../../api/routes';
import type {
    FlightSchedule,
    FlightScheduleCreateDto,
    FlightScheduleQueryParams,
    FlightScheduleUpdateDto,
} from '../types/flightSchedule.types';

export const flightSchedulesApi = {
    getAll: (params: FlightScheduleQueryParams = {}): Promise<FlightSchedule[]> => {
        return apiRequest<FlightSchedule[]>(API_ROUTES.FLIGHT_SCHEDULES, {
            method: 'GET',
            query: {
                flightNumber: params.flightNumber?.trim() || undefined,
                departureAirport: params.departureAirport?.trim().toUpperCase() || undefined,
                arrivalAirport: params.arrivalAirport?.trim().toUpperCase() || undefined,
                aircraftId: params.aircraftId,
                sortBy: params.sortBy,
                sortDirection: params.sortDirection,
            },
        });
    },

    getById: (id: number): Promise<FlightSchedule> => {
        return apiRequest<FlightSchedule>(`${API_ROUTES.FLIGHT_SCHEDULES}/${id}`, {
            method: 'GET',
        });
    },

    create: (dto: FlightScheduleCreateDto): Promise<FlightSchedule> => {
        return apiRequest<FlightSchedule>(API_ROUTES.FLIGHT_SCHEDULES, {
            method: 'POST',
            body: dto,
        });
    },

    update: (id: number, dto: FlightScheduleUpdateDto): Promise<FlightSchedule> => {
        return apiRequest<FlightSchedule>(`${API_ROUTES.FLIGHT_SCHEDULES}/${id}`, {
            method: 'PATCH',
            body: dto,
        });
    },

    remove: (id: number): Promise<void> => {
        return apiRequest<void>(`${API_ROUTES.FLIGHT_SCHEDULES}/${id}`, {
            method: 'DELETE',
        });
    },
};