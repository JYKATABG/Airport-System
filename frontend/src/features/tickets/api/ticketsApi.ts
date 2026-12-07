import { apiRequest } from '../../../api/client';
import { API_ROUTES } from '../../../api/routes';
import type {
    Ticket,
    TicketCreateDto,
    TicketQueryParams,
    TicketUpdateDto,
} from '../types/ticket.types';

const ticketsRoute =
    (API_ROUTES as Record<string, string | undefined>).TICKETS ?? '/api/Ticket';

export const ticketsApi = {
    async getAll(params: TicketQueryParams = {}): Promise<Ticket[]> {
        const data = await apiRequest<unknown>(ticketsRoute, {
            method: 'GET',
            query: {
                flightScheduleId: params.flightScheduleId,
                seatNumber: params.seatNumber?.trim() || undefined,
                status:
                    params.statusFilter && params.statusFilter !== 'ALL'
                        ? params.statusFilter
                        : undefined,
                sortBy: params.sortBy,
                sortDirection: params.sortDirection,
            },
        });
        return Array.isArray(data) ? (data as Ticket[]) : [];
    },

    async getMine(params: TicketQueryParams = {}): Promise<Ticket[]> {
        const data = await apiRequest<unknown>(ticketsRoute, {
            method: 'GET',
            query: {
                flightScheduleId: params.flightScheduleId,
                seatNumber: params.seatNumber?.trim() || undefined,
                status:
                    params.statusFilter && params.statusFilter !== 'ALL'
                        ? params.statusFilter
                        : undefined,
                sortBy: params.sortBy,
                sortDirection: params.sortDirection,
            },
        });
        return Array.isArray(data) ? (data as Ticket[]) : [];
    },

    create(dto: TicketCreateDto): Promise<Ticket> {
        return apiRequest<Ticket>(ticketsRoute, {
            method: 'POST',
            body: dto,
        });
    },

    update(id: number, dto: TicketUpdateDto): Promise<Ticket> {
        return apiRequest<Ticket>(`${ticketsRoute}/${id}`, {
            method: 'PATCH',
            body: dto,
        });
    },

    cancel(id: number): Promise<void> {
        return apiRequest<void>(`${ticketsRoute}/${id}`, {
            method: 'DELETE',
        });
    },

    async getOccupiedSeats(flightScheduleId: number): Promise<string[]> {
        const data = await apiRequest<unknown>(`${ticketsRoute}/occupied-seats`, {
            method: 'GET',
            query: { flightScheduleId },
        });
        return Array.isArray(data) ? data.map((s) => String(s)) : [];
    },
};