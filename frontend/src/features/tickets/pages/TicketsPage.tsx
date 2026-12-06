import { useEffect, useMemo, useState } from 'react';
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
import { TicketFormModal } from '../components/TicketFormModal';
import { TicketsTable } from '../components/TicketsTable';
import { useTickets } from '../hooks/useTickets';
import type { Ticket, TicketSortBy } from '../types/ticket.types';
import type { FlightSchedule } from '../../flightSchedule/types/flightSchedule.types';
import { flightSchedulesApi } from '../../flightSchedule/api/flightSchedulesApi';
import { ConfirmModal } from '../../../ui/ConfirmModal';

const STATUS_OPTIONS = [
    { value: 'ALL', label: 'All Statuses' },
    { value: 'Booked', label: 'Booked' },
    { value: 'CheckedIn', label: 'Checked In' },
    { value: 'Cancelled', label: 'Cancelled' },
];

const SORT_OPTIONS: Array<{ value: TicketSortBy; label: string }> = [
    { value: 'purchasedAt', label: 'Purchase Date' },
    { value: 'price', label: 'Price' },
    { value: 'seatNumber', label: 'Seat Number' },
    { value: 'flightScheduleId', label: 'Flight ID' },
];

export function TicketsPage() {
    const { isAdmin } = useAuth();
    const {
        tickets,
        params,
        setParams,
        loading,
        submitting,
        error,
        createTicket,
        updateTicket,
        deleteTicket,
    } = useTickets();

    const [flights, setFlights] = useState<FlightSchedule[]>([]);
    const [formOpened, { open: openForm, close: closeForm }] = useDisclosure(false);
    const [editingTicket, setEditingTicket] = useState<Ticket | null>(null);
    const [deletingTicket, setDeletingTicket] = useState<Ticket | null>(null);

    useEffect(() => {
        let active = true;
        flightSchedulesApi
            .getAll()
            .then((list) => {
                if (active) setFlights(Array.isArray(list) ? list : []);
            })
            .catch(() => {
                if (active) setFlights([]);
            });
        return () => {
            active = false;
        };
    }, []);

    const flightsById = useMemo(() => {
        const map = new Map<number, FlightSchedule>();
        for (const f of flights) {
            map.set(f.id, f);
        }
        return map;
    }, [flights]);

    const handleOpenCreate = () => {
        setEditingTicket(null);
        openForm();
    };

    const handleOpenEdit = (item: Ticket) => {
        setEditingTicket(item);
        openForm();
    };

    const handleConfirmDelete = async () => {
        if (!deletingTicket) return;
        const ok = await deleteTicket(deletingTicket.id);
        if (ok) {
            setDeletingTicket(null);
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
                <Title order={2}>Tickets</Title>
                <Button leftSection={<IconPlus size={16} />} onClick={handleOpenCreate}>
                    Create Ticket
                </Button>
            </Group>

            <Group wrap="wrap">
                <TextInput
                    placeholder="Search seat (e.g. 12A)"
                    leftSection={<IconSearch size={16} />}
                    value={params.seatNumber ?? ''}
                    onChange={(e) => {
                        const value = e.currentTarget?.value ?? e.target?.value ?? '';
                        setParams((prev) => ({ ...prev, seatNumber: value }));
                    }}
                    w={190}
                />

                <Select
                    placeholder="Status"
                    data={STATUS_OPTIONS}
                    value={params.statusFilter ?? 'ALL'}
                    onChange={(value) =>
                        setParams((prev) => ({
                            ...prev,
                            statusFilter: (value as typeof params.statusFilter) ?? 'ALL',
                        }))
                    }
                    w={165}
                />

                <Group gap="xs">
                    <Select
                        placeholder="Sort by"
                        data={SORT_OPTIONS}
                        value={params.sortBy ?? 'purchasedAt'}
                        onChange={(value) =>
                            setParams((prev) => ({
                                ...prev,
                                sortBy: (value as TicketSortBy | null) ?? 'purchasedAt',
                            }))
                        }
                        w={175}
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

            <TicketsTable
                tickets={tickets}
                flightsById={flightsById}
                loading={loading}
                canManage={isAdmin || true}
                onEdit={handleOpenEdit}
                onDelete={setDeletingTicket}
            />

            <TicketFormModal
                opened={formOpened}
                ticket={editingTicket}
                loading={submitting}
                onClose={closeForm}
                onCreate={createTicket}
                onUpdate={updateTicket}
            />

            <ConfirmModal
                opened={Boolean(deletingTicket)}
                title="Delete Ticket"
                message={`Are you sure you want to delete ticket #${deletingTicket?.id ?? ''} (Seat ${deletingTicket?.seatNumber ?? ''})?`}
                loading={submitting}
                onClose={() => setDeletingTicket(null)}
                onConfirm={handleConfirmDelete}
            />
        </Stack>
    );
}