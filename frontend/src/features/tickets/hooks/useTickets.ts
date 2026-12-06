import { useCallback, useEffect, useMemo, useState } from 'react';
import { notifications } from '@mantine/notifications';
import { useAuth } from '../../../auth/AuthContext';
import { ApiError } from '../../../types/api.types';
import { formatApiError } from '../../../utils/apiError';
import { ticketsApi } from '../api/ticketsApi';
import type {
    Ticket,
    TicketCreateDto,
    TicketQueryParams,
    TicketStatus,
    TicketUpdateDto,
} from '../types/ticket.types';

export function normalizeTicketStatus(status: unknown): TicketStatus {
    const value = String(status ?? '').trim();

    switch (value) {
        case 'Booked':
        case '0':
            return 'Booked';
        case 'Cancelled':
        case '1':
            return 'Cancelled';
        case 'CheckedIn':
        case '2':
            return 'CheckedIn';
        default:
            return 'Unknown';
    }
}

export function useTickets(initialParams: TicketQueryParams = {}) {
    const { token } = useAuth();
    const [rawTickets, setRawTickets] = useState<Ticket[]>([]);
    const [params, setParams] = useState<TicketQueryParams>({
        statusFilter: 'ALL',
        sortBy: 'purchasedAt',
        sortDirection: 'desc',
        ...initialParams,
    });
    const [loading, setLoading] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const fetchTickets = useCallback(async () => {
        if (!token) {
            setRawTickets([]);
            return;
        }
        setLoading(true);
        setError(null);
        try {
            const data = await ticketsApi.getAll();
            setRawTickets(Array.isArray(data) ? data : []);
        } catch (err) {
            const msg =
                err instanceof ApiError && err.status === 401
                    ? 'Your session has expired or you are not signed in (401 Unauthorized).'
                    : formatApiError(err, 'Failed to load tickets.');
            setError(msg);
        } finally {
            setLoading(false);
        }
    }, [token]);

    useEffect(() => {
        void fetchTickets();
    }, [fetchTickets]);

    const tickets = useMemo(() => {
        const seatQuery = params.seatNumber?.trim().toLowerCase() ?? '';
        const statusFilter = params.statusFilter ?? 'ALL';

        const filtered = rawTickets.filter((ticket) => {
            if (seatQuery && !ticket.seatNumber.toLowerCase().includes(seatQuery)) {
                return false;
            }
            if (params.flightScheduleId && ticket.flightScheduleId !== params.flightScheduleId) {
                return false;
            }
            if (statusFilter !== 'ALL') {
                if (normalizeTicketStatus(ticket.status) !== statusFilter) {
                    return false;
                }
            }
            return true;
        });

        const sortBy = params.sortBy;
        const direction = params.sortDirection === 'asc' ? 1 : -1;

        if (!sortBy) return filtered;

        filtered.sort((a, b) => {
            if (sortBy === 'purchasedAt') {
                return (new Date(a.purchasedAt).getTime() - new Date(b.purchasedAt).getTime()) * direction;
            }
            if (sortBy === 'price') {
                return (Number(a.price) - Number(b.price)) * direction;
            }
            if (sortBy === 'seatNumber') {
                return a.seatNumber.localeCompare(b.seatNumber) * direction;
            }
            if (sortBy === 'flightScheduleId') {
                return (a.flightScheduleId - b.flightScheduleId) * direction;
            }
            return 0;
        });

        return filtered;
    }, [
        rawTickets,
        params.seatNumber,
        params.flightScheduleId,
        params.statusFilter,
        params.sortBy,
        params.sortDirection,
    ]);

    const createTicket = async (dto: TicketCreateDto): Promise<boolean> => {
        setSubmitting(true);
        try {
            await ticketsApi.create(dto);
            notifications.show({
                title: 'Ticket Created',
                message: `Ticket for seat ${dto.seatNumber} has been created.`,
                color: 'green',
            });
            await fetchTickets();
            return true;
        } catch (err) {
            notifications.show({
                title: 'Create Failed',
                message: formatApiError(err, 'Failed to create ticket.'),
                color: 'red',
            });
            return false;
        } finally {
            setSubmitting(false);
        }
    };

    const updateTicket = async (id: number, dto: TicketUpdateDto): Promise<boolean> => {
        setSubmitting(true);
        try {
            await ticketsApi.update(id, dto);
            notifications.show({
                title: 'Ticket Updated',
                message: 'Ticket changes have been saved.',
                color: 'blue',
            });
            await fetchTickets();
            return true;
        } catch (err) {
            notifications.show({
                title: 'Update Failed',
                message: formatApiError(err, 'Failed to update ticket.'),
                color: 'red',
            });
            return false;
        } finally {
            setSubmitting(false);
        }
    };

    const deleteTicket = async (id: number): Promise<boolean> => {
        setSubmitting(true);
        try {
            await ticketsApi.remove(id);
            notifications.show({
                title: 'Ticket Deleted',
                message: 'The ticket has been removed.',
                color: 'orange',
            });
            await fetchTickets();
            return true;
        } catch (err) {
            notifications.show({
                title: 'Delete Failed',
                message: formatApiError(err, 'Failed to delete ticket.'),
                color: 'red',
            });
            return false;
        } finally {
            setSubmitting(false);
        }
    };

    return {
        tickets,
        params,
        setParams,
        loading,
        submitting,
        error,
        refetch: fetchTickets,
        createTicket,
        updateTicket,
        deleteTicket,
    };
}