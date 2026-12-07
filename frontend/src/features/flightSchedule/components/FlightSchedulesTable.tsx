import { ActionIcon, Badge, Group, Loader, Paper, Table, Text } from '@mantine/core';
import { IconArmchair, IconEdit, IconTrash } from '@tabler/icons-react';
import type { FlightSchedule } from '../types/flightSchedule.types';

interface FlightSchedulesTableProps {
    schedules: FlightSchedule[];
    loading: boolean;
    canManage: boolean;
    onInspectSeats: (schedule: FlightSchedule) => void;
    onEdit: (schedule: FlightSchedule) => void;
    onDelete: (schedule: FlightSchedule) => void;
}

function formatDuration(minutes: number): string {
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

export function FlightSchedulesTable({
    schedules,
    loading,
    canManage,
    onInspectSeats,
    onEdit,
    onDelete,
}: FlightSchedulesTableProps) {
    if (loading) {
        return (
            <Paper withBorder p="xl" radius="md">
                <Group justify="center">
                    <Loader size="sm" />
                    <Text size="sm" c="dimmed">
                        Loading flight schedules...
                    </Text>
                </Group>
            </Paper>
        );
    }

    if (schedules.length === 0) {
        return (
            <Paper withBorder p="xl" radius="md">
                <Text ta="center" c="dimmed">
                    No flight schedules match your search criteria.
                </Text>
            </Paper>
        );
    }

    return (
        <Paper withBorder radius="md" style={{ overflowX: 'auto' }}>
            <Table striped highlightOnHover verticalSpacing="sm">
                <Table.Thead>
                    <Table.Tr>
                        <Table.Th>Flight</Table.Th>
                        <Table.Th>Route</Table.Th>
                        <Table.Th>Departure</Table.Th>
                        <Table.Th>Duration</Table.Th>
                        <Table.Th>Aircraft</Table.Th>
                        <Table.Th>Price</Table.Th>
                        {canManage && <Table.Th ta="right">Actions</Table.Th>}
                    </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                    {schedules.map((item) => {
                        const departureDate = new Date(item.departureTime);
                        const isPast = departureDate.getTime() <= Date.now();
                        return (
                            <Table.Tr key={item.id}>
                                <Table.Td fw={600}>{item.flightNumber}</Table.Td>
                                <Table.Td>
                                    <Group gap="xs">
                                        <Badge variant="light" color="blue">
                                            {item.departureAirport}
                                        </Badge>
                                        <Text size="xs" c="dimmed">
                                            →
                                        </Text>
                                        <Badge variant="light" color="teal">
                                            {item.arrivalAirport}
                                        </Badge>
                                    </Group>
                                </Table.Td>
                                <Table.Td>
                                    <Group gap="xs">
                                        <Text size="sm">{departureDate.toLocaleString('en-GB')}</Text>
                                        {isPast && (
                                            <Badge size="xs" color="gray" variant="outline">
                                                Departed
                                            </Badge>
                                        )}
                                    </Group>
                                </Table.Td>
                                <Table.Td>{formatDuration(item.estimatedDurationMinutes)}</Table.Td>
                                <Table.Td>
                                    {item.aircraftRegistrationNumber
                                        ? `${item.aircraftRegistrationNumber}${item.aircraftModelName ? ` (${item.aircraftModelName})` : ''}`
                                        : `#${item.aircraftId}`}
                                </Table.Td>
                                <Table.Td fw={500}>{item.ticketPrice.toFixed(2)} €</Table.Td>
                                {canManage && (
                                    <Table.Td>
                                        <Group gap="xs" justify="flex-end">
                                            <ActionIcon
                                                variant="subtle"
                                                color="teal"
                                                aria-label="Inspect cabin seats"
                                                title="Inspect cabin seats"
                                                onClick={() => onInspectSeats(item)}
                                            >
                                                <IconArmchair size={16} />
                                            </ActionIcon>
                                            <ActionIcon
                                                variant="subtle"
                                                color="blue"
                                                aria-label="Edit flight"
                                                title="Edit flight"
                                                onClick={() => onEdit(item)}
                                            >
                                                <IconEdit size={16} />
                                            </ActionIcon>
                                            <ActionIcon
                                                variant="subtle"
                                                color="red"
                                                aria-label="Delete flight"
                                                title="Delete flight"
                                                onClick={() => onDelete(item)}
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