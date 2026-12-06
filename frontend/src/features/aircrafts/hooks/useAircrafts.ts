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

export function useAircrafts(initialParams: AircraftQueryParams = { pageNumber: 1, pageSize: 10 }) {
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
                    ? 'Нямате активна сесия (401 Unauthorized). Влезте в профила си или въведете JWT токен.'
                    : err instanceof Error
                        ? err.message
                        : 'Грешка при зареждане на самолетите.';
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
                title: 'Успешно добавяне',
                message: `Самолет ${dto.registrationNumber} е добавен.`,
                color: 'green',
            });
            await fetchAircrafts();
            return true;
        } catch (err) {
            const msg =
                err instanceof ApiError && err.status === 409
                    ? 'Самолет с този регистрационен номер вече съществува (409).'
                    : err instanceof ApiError && err.status === 403
                        ? 'Само администратори могат да добавят самолети (403).'
                        : err instanceof Error
                            ? err.message
                            : 'Неуспешно създаване.';
            notifications.show({ title: 'Грешка', message: msg, color: 'red' });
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
                title: 'Обновено',
                message: 'Данните за самолета са запазени.',
                color: 'blue',
            });
            await fetchAircrafts();
            return true;
        } catch (err) {
            const msg =
                err instanceof ApiError && err.status === 403
                    ? 'Нямате права за редакция (403).'
                    : err instanceof Error
                        ? err.message
                        : 'Неуспешна редакция.';
            notifications.show({ title: 'Грешка', message: msg, color: 'red' });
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
                title: 'Изтрито',
                message: 'Самолетът беше премахнат.',
                color: 'orange',
            });
            await fetchAircrafts();
            return true;
        } catch (err) {
            const msg =
                err instanceof ApiError && err.status === 403
                    ? 'Нямате права за изтриване (403).'
                    : err instanceof Error
                        ? err.message
                        : 'Неуспешно изтриване.';
            notifications.show({ title: 'Грешка', message: msg, color: 'red' });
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