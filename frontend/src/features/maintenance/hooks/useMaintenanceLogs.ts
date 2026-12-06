import { useCallback, useEffect, useMemo, useState } from 'react';
import { notifications } from '@mantine/notifications';
import { useAuth } from '../../../auth/AuthContext';
import { ApiError } from '../../../types/api.types';
import { formatApiError } from '../../../utils/apiError';
import { maintenanceLogsApi } from '../api/maintenanceLogsApi';
import type {
    MaintenanceLog,
    MaintenanceLogCreateDto,
    MaintenanceLogQueryParams,
    MaintenanceLogUpdateDto,
} from '../types/maintenanceLog.types';

export function useMaintenanceLogs(initialParams: MaintenanceLogQueryParams = {}) {
    const { token } = useAuth();
    const [rawLogs, setRawLogs] = useState<MaintenanceLog[]>([]);
    const [params, setParams] = useState<MaintenanceLogQueryParams>({
        sortBy: 'loggedAt',
        sortDirection: 'desc',
        ...initialParams,
    });
    const [loading, setLoading] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const fetchLogs = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const data = await maintenanceLogsApi.getAll({
                aircraftId: params.aircraftId,
                criticalOnly: params.criticalOnly,
            });
            setRawLogs(Array.isArray(data) ? data : []);
        } catch (err) {
            const msg =
                err instanceof ApiError && err.status === 401
                    ? 'Your session has expired or you are not signed in (401 Unauthorized).'
                    : formatApiError(err, 'Failed to load maintenance logs.');
            setError(msg);
        } finally {
            setLoading(false);
        }
    }, [params.aircraftId, params.criticalOnly, token]);

    useEffect(() => {
        void fetchLogs();
    }, [fetchLogs]);

    const logs = useMemo(() => {
        const techQuery = params.technicianName?.trim().toLowerCase() ?? '';
        const descQuery = params.workDescription?.trim().toLowerCase() ?? '';

        const filtered = rawLogs.filter((item) => {
            if (techQuery && !item.technicianName.toLowerCase().includes(techQuery)) {
                return false;
            }
            if (descQuery && !item.workDescription.toLowerCase().includes(descQuery)) {
                return false;
            }
            if (params.aircraftId && item.aircraftId !== params.aircraftId) {
                return false;
            }
            if (params.criticalOnly && !item.isCriticalRepair) {
                return false;
            }
            return true;
        });

        const sortBy = params.sortBy;
        const direction = params.sortDirection === 'asc' ? 1 : -1;

        if (!sortBy) return filtered;

        filtered.sort((a, b) => {
            if (sortBy === 'loggedAt') {
                return (new Date(a.loggedAt).getTime() - new Date(b.loggedAt).getTime()) * direction;
            }
            if (sortBy === 'costUsd') {
                return (a.costUsd - b.costUsd) * direction;
            }
            if (sortBy === 'technicianName') {
                return a.technicianName.localeCompare(b.technicianName) * direction;
            }
            if (sortBy === 'aircraftId') {
                return (a.aircraftId - b.aircraftId) * direction;
            }
            return 0;
        });

        return filtered;
    }, [
        rawLogs,
        params.technicianName,
        params.workDescription,
        params.aircraftId,
        params.criticalOnly,
        params.sortBy,
        params.sortDirection,
    ]);

    const createLog = async (dto: MaintenanceLogCreateDto): Promise<boolean> => {
        setSubmitting(true);
        try {
            await maintenanceLogsApi.create(dto);
            notifications.show({
                title: 'Maintenance Log Created',
                message: `Log entry by ${dto.technicianName} has been saved.`,
                color: 'green',
            });
            await fetchLogs();
            return true;
        } catch (err) {
            notifications.show({
                title: 'Create Failed',
                message: formatApiError(err, 'Failed to create maintenance log.'),
                color: 'red',
            });
            return false;
        } finally {
            setSubmitting(false);
        }
    };

    const updateLog = async (id: number, dto: MaintenanceLogUpdateDto): Promise<boolean> => {
        setSubmitting(true);
        try {
            await maintenanceLogsApi.update(id, dto);
            notifications.show({
                title: 'Maintenance Log Updated',
                message: 'Maintenance log changes have been saved.',
                color: 'blue',
            });
            await fetchLogs();
            return true;
        } catch (err) {
            notifications.show({
                title: 'Update Failed',
                message: formatApiError(err, 'Failed to update maintenance log.'),
                color: 'red',
            });
            return false;
        } finally {
            setSubmitting(false);
        }
    };

    const deleteLog = async (id: number): Promise<boolean> => {
        setSubmitting(true);
        try {
            await maintenanceLogsApi.remove(id);
            notifications.show({
                title: 'Maintenance Log Deleted',
                message: 'The maintenance log entry has been removed.',
                color: 'orange',
            });
            await fetchLogs();
            return true;
        } catch (err) {
            notifications.show({
                title: 'Delete Failed',
                message: formatApiError(err, 'Failed to delete maintenance log.'),
                color: 'red',
            });
            return false;
        } finally {
            setSubmitting(false);
        }
    };

    return {
        logs,
        params,
        setParams,
        loading,
        submitting,
        error,
        refetch: fetchLogs,
        createLog,
        updateLog,
        deleteLog,
    };
}