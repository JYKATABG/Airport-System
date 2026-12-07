import { useState } from 'react';
import {
    ActionIcon,
    Alert,
    Button,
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
import { ConfirmModal } from '../../../ui/ConfirmModal';
import { AdminFlightSeatsModal } from '../components/AdminFlightSeatsModal';
import { FlightScheduleFormModal } from '../components/FlightScheduleFormModal';
import { FlightSchedulesTable } from '../components/FlightSchedulesTable';
import { useFlightSchedules } from '../hooks/useFlightSchedules';
import type {
    FlightSchedule,
    FlightScheduleCreateDto,
    FlightScheduleSortBy,
} from '../types/flightSchedule.types';

const SORT_OPTIONS: Array<{ value: FlightScheduleSortBy; label: string }> = [
    { value: 'departureTime', label: 'Departure Time' },
    { value: 'flightNumber', label: 'Flight Number' },
    { value: 'ticketPrice', label: 'Ticket Price' },
    { value: 'estimatedDurationMinutes', label: 'Duration' },
];

export function FlightSchedulesPage() {
    const { isAdmin } = useAuth();
    const {
        schedules,
        params,
        setParams,
        loading,
        submitting,
        error,
        createSchedule,
        updateSchedule,
        deleteSchedule,
    } = useFlightSchedules();

    const [formOpened, { open: openForm, close: closeForm }] = useDisclosure(false);
    const [editingSchedule, setEditingSchedule] = useState<FlightSchedule | null>(null);
    const [deletingSchedule, setDeletingSchedule] = useState<FlightSchedule | null>(null);
    const [inspectingSeatsSchedule, setInspectingSeatsSchedule] = useState<FlightSchedule | null>(null);

    const handleOpenCreate = () => {
        setEditingSchedule(null);
        openForm();
    };

    const handleOpenEdit = (item: FlightSchedule) => {
        setEditingSchedule(item);
        openForm();
    };

    const handleFormSubmit = async (values: FlightScheduleCreateDto): Promise<boolean> => {
        if (editingSchedule) {
            return updateSchedule(editingSchedule.id, values);
        }
        return createSchedule(values);
    };

    const handleConfirmDelete = async () => {
        if (!deletingSchedule) return;
        const ok = await deleteSchedule(deletingSchedule.id);
        if (ok) {
            setDeletingSchedule(null);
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
                <Title order={2}>Flight Schedules</Title>
                {isAdmin && (
                    <Button leftSection={<IconPlus size={16} />} onClick={handleOpenCreate}>
                        Add Flight
                    </Button>
                )}
            </Group>

            <Group wrap="wrap">
                <TextInput
                    placeholder="Flight number (e.g. LZ-101)"
                    leftSection={<IconSearch size={16} />}
                    value={params.flightNumber ?? ''}
                    onChange={(e) => {
                        const value = e.currentTarget?.value ?? e.target?.value ?? '';
                        setParams((prev) => ({ ...prev, flightNumber: value }));
                    }}
                    w={220}
                />
                <TextInput
                    placeholder="From (IATA, e.g. SOF)"
                    maxLength={3}
                    value={params.departureAirport ?? ''}
                    onChange={(e) => {
                        const value = e.currentTarget?.value ?? e.target?.value ?? '';
                        setParams((prev) => ({ ...prev, departureAirport: value }));
                    }}
                    w={180}
                />
                <TextInput
                    placeholder="To (IATA, e.g. FCO)"
                    maxLength={3}
                    value={params.arrivalAirport ?? ''}
                    onChange={(e) => {
                        const value = e.currentTarget?.value ?? e.target?.value ?? '';
                        setParams((prev) => ({ ...prev, arrivalAirport: value }));
                    }}
                    w={180}
                />

                <Group gap="xs">
                    <Select
                        placeholder="Sort by"
                        data={SORT_OPTIONS}
                        value={params.sortBy ?? 'departureTime'}
                        onChange={(value) =>
                            setParams((prev) => ({
                                ...prev,
                                sortBy: (value as FlightScheduleSortBy | null) ?? 'departureTime',
                            }))
                        }
                        w={190}
                    />
                    <ActionIcon
                        variant="default"
                        size="input-sm"
                        aria-label="Toggle sort direction"
                        onClick={toggleSortDirection}
                    >
                        {(params.sortDirection ?? 'asc') === 'asc' ? (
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

            <FlightSchedulesTable
                schedules={schedules}
                loading={loading}
                canManage={isAdmin}
                onInspectSeats={setInspectingSeatsSchedule}
                onEdit={handleOpenEdit}
                onDelete={setDeletingSchedule}
            />

            <AdminFlightSeatsModal
                opened={Boolean(inspectingSeatsSchedule)}
                flight={inspectingSeatsSchedule}
                onClose={() => setInspectingSeatsSchedule(null)}
            />

            <FlightScheduleFormModal
                opened={formOpened}
                schedule={editingSchedule}
                loading={submitting}
                onClose={closeForm}
                onSubmit={handleFormSubmit}
            />

            <ConfirmModal
                opened={Boolean(deletingSchedule)}
                title="Delete Flight Schedule"
                message={`Are you sure you want to delete flight ${deletingSchedule?.flightNumber ?? ''}?`}
                loading={submitting}
                onClose={() => setDeletingSchedule(null)}
                onConfirm={handleConfirmDelete}
            />
        </Stack>
    );
}