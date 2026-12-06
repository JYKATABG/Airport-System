import { ActionIcon, Badge, Group, Loader, Paper, Table, Text } from '@mantine/core';
import { IconEdit, IconTrash } from '@tabler/icons-react';
import type { MaintenanceLog } from '../types/maintenanceLog.types';

interface MaintenanceLogsTableProps {
    logs: MaintenanceLog[];
    loading: boolean;
    canManage: boolean;
    onEdit: (log: MaintenanceLog) => void;
    onDelete: (log: MaintenanceLog) => void;
}

export function MaintenanceLogsTable({
    logs,
    loading,
    canManage,
    onEdit,
    onDelete,
}: MaintenanceLogsTableProps) {
    if (loading) {
        return (
            <Paper withBorder p="xl" radius="md">
                <Group justify="center">
                    <Loader size="sm" />
                    <Text size="sm" c="dimmed">
                        Loading maintenance logs...
                    </Text>
                </Group>
            </Paper>
        );
    }

    if (logs.length === 0) {
        return (
            <Paper withBorder p="xl" radius="md">
                <Text ta="center" c="dimmed">
                    No maintenance logs match your search criteria.
                </Text>
            </Paper>
        );
    }

    return (
        <Paper withBorder radius="md" style={{ overflowX: 'auto' }}>
            <Table striped highlightOnHover verticalSpacing="sm">
                <Table.Thead>
                    <Table.Tr>
                        <Table.Th>Aircraft</Table.Th>
                        <Table.Th>Technician</Table.Th>
                        <Table.Th>Work Description</Table.Th>
                        <Table.Th>Logged At</Table.Th>
                        <Table.Th>Severity</Table.Th>
                        <Table.Th>Cost (USD)</Table.Th>
                        {canManage && <Table.Th ta="right">Actions</Table.Th>}
                    </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                    {logs.map((item) => (
                        <Table.Tr key={item.id}>
                            <Table.Td fw={600}>
                                {item.aircraftRegistrationNumber
                                    ? `${item.aircraftRegistrationNumber}${item.aircraftModelName ? ` (${item.aircraftModelName})` : ''}`
                                    : `#${item.aircraftId}`}
                            </Table.Td>
                            <Table.Td>{item.technicianName}</Table.Td>
                            <Table.Td maw={340}>
                                <Text size="sm" lineClamp={2}>
                                    {item.workDescription}
                                </Text>
                            </Table.Td>
                            <Table.Td>
                                <Text size="sm">{new Date(item.loggedAt).toLocaleString('en-GB')}</Text>
                            </Table.Td>
                            <Table.Td>
                                {item.isCriticalRepair ? (
                                    <Badge color="red" variant="light">
                                        Critical
                                    </Badge>
                                ) : (
                                    <Badge color="gray" variant="light">
                                        Standard
                                    </Badge>
                                )}
                            </Table.Td>
                            <Table.Td fw={500}>${item.costUsd.toFixed(2)}</Table.Td>
                            {canManage && (
                                <Table.Td>
                                    <Group gap="xs" justify="flex-end">
                                        <ActionIcon
                                            variant="subtle"
                                            color="blue"
                                            aria-label="Edit maintenance log"
                                            onClick={() => onEdit(item)}
                                        >
                                            <IconEdit size={16} />
                                        </ActionIcon>
                                        <ActionIcon
                                            variant="subtle"
                                            color="red"
                                            aria-label="Delete maintenance log"
                                            onClick={() => onDelete(item)}
                                        >
                                            <IconTrash size={16} />
                                        </ActionIcon>
                                    </Group>
                                </Table.Td>
                            )}
                        </Table.Tr>
                    ))}
                </Table.Tbody>
            </Table>
        </Paper>
    );
}