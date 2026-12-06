import { ActionIcon, Badge, Group, Loader, Paper, Table, Text } from '@mantine/core';
import { IconEdit, IconTrash } from '@tabler/icons-react';
import { normalizeTicketStatus } from '../hooks/useTickets';
import type { Ticket, TicketStatus } from '../types/ticket.types';
import type { FlightSchedule } from '../../flightSchedule/types/flightSchedule.types';

interface TicketsTableProps {
    tickets: Ticket[];
    flightsById: Map<number, FlightSchedule>;
    loading: boolean;
    canManage: boolean;
    onEdit: (ticket: Ticket) => void;
    onDelete: (ticket: Ticket) => void;
}

function getStatusBadgeColor(status: TicketStatus): string {
    if (status === 'Booked') return 'green';
    if (status === 'CheckedIn') return 'blue';
    if (status === 'Cancelled') return 'red';
    return 'gray';
}

export function TicketsTable({
    tickets,
    flightsById,
    loading,
    canManage,
    onEdit,
    onDelete,
}: TicketsTableProps) {
    if (loading) {
        return (
            <Paper withBorder p="xl" radius="md">
                <Group justify="center">
                    <Loader size="sm" />
                    <Text size="sm" c="dimmed">
                        Loading tickets...
                    </Text>
                </Group>
            </Paper>
        );
    }

    if (tickets.length === 0) {
        return (
            <Paper withBorder p="xl" radius="md">
                <Text ta="center" c="dimmed">
                    No tickets match your criteria.
                </Text>
            </Paper>
        );
    }

    return (
        <Paper withBorder radius="md" style={{ overflowX: 'auto' }}>
            <Table striped highlightOnHover verticalSpacing="sm">
                <Table.Thead>
                    <Table.Tr>
                        <Table.Th>Ticket #</Table.Th>
                        <Table.Th>Flight</Table.Th>
                        <Table.Th>Aircraft</Table.Th>
                        <Table.Th>Seat</Table.Th>
                        <Table.Th>Status</Table.Th>
                        <Table.Th>Purchased At</Table.Th>
                        <Table.Th>Price</Table.Th>
                        {canManage && <Table.Th ta="right">Actions</Table.Th>}
                    </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                    {tickets.map((ticket) => {
                        const status = normalizeTicketStatus(ticket.status);
                        const flight = flightsById.get(ticket.flightScheduleId);
                        return (
                            <Table.Tr key={ticket.id}>
                                <Table.Td fw={600}>#{ticket.id}</Table.Td>
                                <Table.Td>
                                    {flight
                                        ? `${flight.flightNumber} (${flight.departureAirport} → ${flight.arrivalAirport})`
                                        : `Flight #${ticket.flightScheduleId}`}
                                </Table.Td>
                                <Table.Td>
                                    {flight?.aircraftRegistrationNumber
                                        ? `${flight.aircraftRegistrationNumber}${flight.aircraftModelName ? ` (${flight.aircraftModelName})` : ''}`
                                        : flight
                                            ? `Aircraft #${flight.aircraftId}`
                                            : '—'}
                                </Table.Td>
                                <Table.Td>
                                    <Badge variant="outline" color="blue">
                                        {ticket.seatNumber}
                                    </Badge>
                                </Table.Td>
                                <Table.Td>
                                    <Badge variant="light" color={getStatusBadgeColor(status)}>
                                        {status}
                                    </Badge>
                                </Table.Td>
                                <Table.Td>
                                    <Text size="sm">{new Date(ticket.purchasedAt).toLocaleString('en-GB')}</Text>
                                </Table.Td>
                                <Table.Td fw={500}>{Number(ticket.price).toFixed(2)} €</Table.Td>
                                {canManage && (
                                    <Table.Td>
                                        <Group gap="xs" justify="flex-end">
                                            <ActionIcon
                                                variant="subtle"
                                                color="blue"
                                                aria-label="Edit ticket"
                                                onClick={() => onEdit(ticket)}
                                            >
                                                <IconEdit size={16} />
                                            </ActionIcon>
                                            <ActionIcon
                                                variant="subtle"
                                                color="red"
                                                aria-label="Delete ticket"
                                                onClick={() => onDelete(ticket)}
                                            >
                                                <IconTrash size={16} />
                                            </ActionIcon>
                                        </Group>
                                    </Table.Td>
                                )}
                            </Table.Tr>
                        );
                    })}
                </Table.Tbody>
            </Table>
        </Paper>
    );
}