import { useCallback, useEffect, useState } from 'react';
import { notifications } from '@mantine/notifications';
import { useAuth } from '../../../auth/AuthContext';
import { ApiError } from '../../../types/api.types';
import { aircraftsApi } from '../api/aircraftsApi';
import type {
    Aircraft,
    AircraftCreateDto,
    AircraftQueryParams,
    AircraftUpdateDto,
} from '../types/aircraft.types';

export function useAircrafts(
    initialParams: AircraftQueryParams = {
        pageNumber: 1,
        pageSize: 10,
        sortBy: 'registrationNumber',
        sortDirection: 'asc',
    }
) {
    const { token } = useAuth();
    const [aircrafts, setAircrafts] = useState<Aircraft[]>([]);
    const [totalCount, setTotalCount] = useState(0);
    const [params, setParams] = useState<AircraftQueryParams>(initialParams);
    const [loading, setLoading] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const fetchAircrafts = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const response = await aircraftsApi.getAll(params);
            if (Array.isArray(response)) {
                setAircrafts(response);
                setTotalCount(response.length);
            } else {
                setAircrafts(response.items ?? []);
                setTotalCount(response.totalCount ?? 0);
            }
        } catch (err) {
            const msg =
                err instanceof ApiError && err.status === 401
                    ? 'Unauthorized session (401). Please sign in or provide a valid JWT token.'
                    : err instanceof Error
                        ? err.message
                        : 'Failed to load aircrafts.';
            setError(msg);
        } finally {
            setLoading(false);
        }
    }, [params, token]);

    useEffect(() => {
        void fetchAircrafts();
    }, [fetchAircrafts]);

    const createAircraft = async (dto: AircraftCreateDto): Promise<boolean> => {
        setSubmitting(true);
        try {
            await aircraftsApi.create(dto);
            notifications.show({
                title: 'Aircraft Created',
                message: `Aircraft ${dto.registrationNumber} has been added.`,
                color: 'green',
            });
            await fetchAircrafts();
            return true;
        } catch (err) {
            const msg =
                err instanceof ApiError && err.status === 409
                    ? 'An aircraft with this registration number already exists (409).'
                    : err instanceof ApiError && err.status === 403
                        ? 'Only administrators can create aircrafts (403).'
                        : err instanceof Error
                            ? err.message
                            : 'Failed to create aircraft.';
            notifications.show({ title: 'Error', message: msg, color: 'red' });
            return false;
        } finally {
            setSubmitting(false);
        }
    };

    const updateAircraft = async (id: number, dto: AircraftUpdateDto): Promise<boolean> => {
        setSubmitting(true);
        try {
            await aircraftsApi.update(id, dto);
            notifications.show({
                title: 'Aircraft Updated',
                message: 'Aircraft details have been saved.',
                color: 'blue',
            });
            await fetchAircrafts();
            return true;
        } catch (err) {
            const msg =
                err instanceof ApiError && err.status === 403
                    ? 'You do not have permission to edit aircrafts (403).'
                    : err instanceof Error
                        ? err.message
                        : 'Failed to update aircraft.';
            notifications.show({ title: 'Error', message: msg, color: 'red' });
            return false;
        } finally {
            setSubmitting(false);
        }
    };

    const deleteAircraft = async (id: number): Promise<boolean> => {
        setSubmitting(true);
        try {
            await aircraftsApi.remove(id);
            notifications.show({
                title: 'Aircraft Deleted',
                message: 'The aircraft has been removed.',
                color: 'orange',
            });
            await fetchAircrafts();
            return true;
        } catch (err) {
            const msg =
                err instanceof ApiError && err.status === 403
                    ? 'You do not have permission to delete aircrafts (403).'
                    : err instanceof Error
                        ? err.message
                        : 'Failed to delete aircraft.';
            notifications.show({ title: 'Error', message: msg, color: 'red' });
            return false;
        } finally {
            setSubmitting(false);
        }
    };

    return {
        aircrafts,
        totalCount,
        params,
        setParams,
        loading,
        submitting,
        error,
        refetch: fetchAircrafts,
        createAircraft,
        updateAircraft,
        deleteAircraft,
    };
}