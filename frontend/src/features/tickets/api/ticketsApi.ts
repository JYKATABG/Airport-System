import { apiRequest } from '../../../api/client';
import { API_ROUTES } from '../../../api/routes';
import type { Ticket, TicketCreateDto, TicketUpdateDto } from '../types/ticket.types';

export const ticketsApi = {
    getAll: (): Promise<Ticket[]> => {
        return apiRequest<Ticket[]>(API_ROUTES.TICKETS, {
            method: 'GET',
        });
    },

    getById: (id: number): Promise<Ticket> => {
        return apiRequest<Ticket>(`${API_ROUTES.TICKETS}/${id}`, {
            method: 'GET',
        });
    },

    create: (dto: TicketCreateDto): Promise<Ticket> => {
        return apiRequest<Ticket>(API_ROUTES.TICKETS, {
            method: 'POST',
            body: dto,
        });
    },

    update: (id: number, dto: TicketUpdateDto): Promise<Ticket> => {
        return apiRequest<Ticket>(`${API_ROUTES.TICKETS}/${id}`, {
            method: 'PATCH',
            body: dto,
        });
    },

    remove: (id: number): Promise<void> => {
        return apiRequest<void>(`${API_ROUTES.TICKETS}/${id}`, {
            method: 'DELETE',
        });
    },
};