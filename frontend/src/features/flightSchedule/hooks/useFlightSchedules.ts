import { useCallback, useEffect, useMemo, useState } from 'react';
import { notifications } from '@mantine/notifications';
import { useAuth } from '../../../auth/AuthContext';
import { ApiError } from '../../../types/api.types';
import { formatApiError } from '../../../utils/apiError';
import { flightSchedulesApi } from '../api/flightSchedulesApi';
import type {
    FlightSchedule,
    FlightScheduleCreateDto,
    FlightScheduleQueryParams,
    FlightScheduleUpdateDto,
} from '../types/flightSchedule.types';

export function useFlightSchedules(initialParams: FlightScheduleQueryParams = {}) {
    const { token } = useAuth();
    const [rawSchedules, setRawSchedules] = useState<FlightSchedule[]>([]);
    const [params, setParams] = useState<FlightScheduleQueryParams>({
        sortBy: 'departureTime',
        sortDirection: 'asc',
        ...initialParams,
    });
    const [loading, setLoading] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const fetchSchedules = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const data = await flightSchedulesApi.getAll({
                flightNumber: params.flightNumber,
                departureAirport: params.departureAirport,
                arrivalAirport: params.arrivalAirport,
                aircraftId: params.aircraftId,
            });
            setRawSchedules(Array.isArray(data) ? data : []);
        } catch (err) {
            const msg =
                err instanceof ApiError && err.status === 401
                    ? 'Your session has expired or you are not signed in (401 Unauthorized).'
                    : formatApiError(err, 'Failed to load flight schedules.');
            setError(msg);
        } finally {
            setLoading(false);
        }
    }, [
        params.flightNumber,
        params.departureAirport,
        params.arrivalAirport,
        params.aircraftId,
        token,
    ]);

    useEffect(() => {
        void fetchSchedules();
    }, [fetchSchedules]);

    const schedules = useMemo(() => {
        const flightQuery = params.flightNumber?.trim().toLowerCase() ?? '';
        const depQuery = params.departureAirport?.trim().toLowerCase() ?? '';
        const arrQuery = params.arrivalAirport?.trim().toLowerCase() ?? '';

        const filtered = rawSchedules.filter((item) => {
            if (flightQuery && !item.flightNumber.toLowerCase().includes(flightQuery)) {
                return false;
            }
            if (depQuery && !item.departureAirport.toLowerCase().includes(depQuery)) {
                return false;
            }
            if (arrQuery && !item.arrivalAirport.toLowerCase().includes(arrQuery)) {
                return false;
            }
            if (params.aircraftId && item.aircraftId !== params.aircraftId) {
                return false;
            }
            return true;
        });

        const sortBy = params.sortBy;
        const direction = params.sortDirection === 'desc' ? -1 : 1;

        if (!sortBy) return filtered;

        filtered.sort((a, b) => {
            if (sortBy === 'flightNumber') {
                return a.flightNumber.localeCompare(b.flightNumber) * direction;
            }
            if (sortBy === 'departureTime') {
                return (
                    (new Date(a.departureTime).getTime() - new Date(b.departureTime).getTime()) * direction
                );
            }
            if (sortBy === 'estimatedDurationMinutes') {
                return (a.estimatedDurationMinutes - b.estimatedDurationMinutes) * direction;
            }
            if (sortBy === 'ticketPrice') {
                return (a.ticketPrice - b.ticketPrice) * direction;
            }
            return 0;
        });

        return filtered;
    }, [
        rawSchedules,
        params.flightNumber,
        params.departureAirport,
        params.arrivalAirport,
        params.aircraftId,
        params.sortBy,
        params.sortDirection,
    ]);

    const createSchedule = async (dto: FlightScheduleCreateDto): Promise<boolean> => {
        setSubmitting(true);
        try {
            await flightSchedulesApi.create(dto);
            notifications.show({
                title: 'Flight Added',
                message: `Flight ${dto.flightNumber} has been scheduled.`,
                color: 'green',
            });
            await fetchSchedules();
            return true;
        } catch (err) {
            notifications.show({
                title: 'Create Failed',
                message: formatApiError(err, 'Failed to add flight schedule.'),
                color: 'red',
            });
            return false;
        } finally {
            setSubmitting(false);
        }
    };

    const updateSchedule = async (id: number, dto: FlightScheduleUpdateDto): Promise<boolean> => {
        setSubmitting(true);
        try {
            await flightSchedulesApi.update(id, dto);
            notifications.show({
                title: 'Flight Updated',
                message: 'Flight schedule changes have been saved.',
                color: 'blue',
            });
            await fetchSchedules();
            return true;
        } catch (err) {
            notifications.show({
                title: 'Update Failed',
                message: formatApiError(err, 'Failed to update flight schedule.'),
                color: 'red',
            });
            return false;
        } finally {
            setSubmitting(false);
        }
    };

    const deleteSchedule = async (id: number): Promise<boolean> => {
        setSubmitting(true);
        try {
            await flightSchedulesApi.remove(id);
            notifications.show({
                title: 'Flight Deleted',
                message: 'The flight schedule entry has been removed.',
                color: 'orange',
            });
            await fetchSchedules();
            return true;
        } catch (err) {
            notifications.show({
                title: 'Delete Failed',
                message: formatApiError(err, 'Failed to delete flight schedule.'),
                color: 'red',
            });
            return false;
        } finally {
            setSubmitting(false);
        }
    };

    return {
        schedules,
        params,
        setParams,
        loading,
        submitting,
        error,
        refetch: fetchSchedules,
        createSchedule,
        updateSchedule,
        deleteSchedule,
    };
}