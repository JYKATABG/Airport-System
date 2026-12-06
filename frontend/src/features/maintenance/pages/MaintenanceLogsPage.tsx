import { useState } from 'react';
import {
    ActionIcon,
    Alert,
    Button,
    Checkbox,
    Group,
    Select,
    Stack,
    TextInput,
    Title,
} from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import {
    IconAlertCircle,
    IconPlus,
    IconSearch,
    IconSortAscending,
    IconSortDescending,
} from '@tabler/icons-react';
import { useAuth } from '../../../auth/AuthContext';
import { MaintenanceLogFormModal } from '../components/MaintenanceLogFormModal';
import { MaintenanceLogsTable } from '../components/MaintenanceLogsTable';
import { useMaintenanceLogs } from '../hooks/useMaintenanceLogs';
import type {
    MaintenanceLog,
    MaintenanceLogCreateDto,
    MaintenanceLogSortBy,
} from '../types/maintenanceLog.types';
import { ConfirmModal } from '../../../ui/ConfirmModal';

const SORT_OPTIONS: Array<{ value: MaintenanceLogSortBy; label: string }> = [
    { value: 'loggedAt', label: 'Logged Date' },
    { value: 'costUsd', label: 'Cost (USD)' },
    { value: 'technicianName', label: 'Technician' },
    { value: 'aircraftId', label: 'Aircraft ID' },
];

export function MaintenanceLogsPage() {
    const { isAdmin } = useAuth();
    const {
        logs,
        params,
        setParams,
        loading,
        submitting,
        error,
        createLog,
        updateLog,
        deleteLog,
    } = useMaintenanceLogs();

    const [formOpened, { open: openForm, close: closeForm }] = useDisclosure(false);
    const [editingLog, setEditingLog] = useState<MaintenanceLog | null>(null);
    const [deletingLog, setDeletingLog] = useState<MaintenanceLog | null>(null);

    const handleOpenCreate = () => {
        setEditingLog(null);
        openForm();
    };

    const handleOpenEdit = (item: MaintenanceLog) => {
        setEditingLog(item);
        openForm();
    };

    const handleFormSubmit = async (values: MaintenanceLogCreateDto): Promise<boolean> => {
        if (editingLog) {
            return updateLog(editingLog.id, values);
        }
        return createLog(values);
    };

    const handleConfirmDelete = async () => {
        if (!deletingLog) return;
        const ok = await deleteLog(deletingLog.id);
        if (ok) {
            setDeletingLog(null);
        }
    };

    const toggleSortDirection = () => {
        setParams((prev) => ({
            ...prev,
            sortDirection: prev.sortDirection === 'desc' ? 'asc' : 'desc',
        }));
    };

    return (
        <Stack gap="md">
            <Group justify="space-between" align="center">
                <Title order={2}>Maintenance Logs</Title>
                {isAdmin && (
                    <Button leftSection={<IconPlus size={16} />} onClick={handleOpenCreate}>
                        Add Maintenance Log
                    </Button>
                )}
            </Group>

            <Group wrap="wrap" align="center">
                <TextInput
                    placeholder="Search technician..."
                    leftSection={<IconSearch size={16} />}
                    value={params.technicianName ?? ''}
                    onChange={(e) => {
                        const value = e.currentTarget?.value ?? e.target?.value ?? '';
                        setParams((prev) => ({ ...prev, technicianName: value }));
                    }}
                    w={200}
                />
                <TextInput
                    placeholder="Search work description..."
                    leftSection={<IconSearch size={16} />}
                    value={params.workDescription ?? ''}
                    onChange={(e) => {
                        const value = e.currentTarget?.value ?? e.target?.value ?? '';
                        setParams((prev) => ({ ...prev, workDescription: value }));
                    }}
                    w={230}
                />

                <Checkbox
                    label="Critical only"
                    checked={Boolean(params.criticalOnly)}
                    onChange={(e) => {
                        const checked = e.currentTarget?.checked ?? e.target?.checked ?? false;
                        setParams((prev) => ({ ...prev, criticalOnly: checked }));
                    }}
                />

                <Group gap="xs">
                    <Select
                        placeholder="Sort by"
                        data={SORT_OPTIONS}
                        value={params.sortBy ?? 'loggedAt'}
                        onChange={(value) =>
                            setParams((prev) => ({
                                ...prev,
                                sortBy: (value as MaintenanceLogSortBy | null) ?? 'loggedAt',
                            }))
                        }
                        w={180}
                    />
                    <ActionIcon
                        variant="default"
                        size="input-sm"
                        aria-label="Toggle sort direction"
                        onClick={toggleSortDirection}
                    >
                        {(params.sortDirection ?? 'desc') === 'asc' ? (
                            <IconSortAscending size={18} />
                        ) : (
                            <IconSortDescending size={18} />
                        )}
                    </ActionIcon>
                </Group>
            </Group>

            {error && (
                <Alert icon={<IconAlertCircle size={16} />} title="Request Error" color="red">
                    {error}
                </Alert>
            )}

            <MaintenanceLogsTable
                logs={logs}
                loading={loading}
                canManage={isAdmin}
                onEdit={handleOpenEdit}
                onDelete={setDeletingLog}
            />

            <MaintenanceLogFormModal
                opened={formOpened}
                log={editingLog}
                existingLogs={logs}
                loading={submitting}
                onClose={closeForm}
                onSubmit={handleFormSubmit}
            />

            <ConfirmModal
                opened={Boolean(deletingLog)}
                title="Delete Maintenance Log"
                message={`Are you sure you want to delete the maintenance log by ${deletingLog?.technicianName ?? ''}?`}
                loading={submitting}
                onClose={() => setDeletingLog(null)}
                onConfirm={handleConfirmDelete}
            />
        </Stack>
    );
}