import { ActionIcon, Badge, Group, Loader, Paper, Table, Text } from '@mantine/core';
import { IconEdit, IconTrash } from '@tabler/icons-react';
import type { Aircraft } from '../types/aircraft.types';

interface AircraftsTableProps {
    aircrafts: Aircraft[];
    loading: boolean;
    canManage: boolean;
    onEdit: (aircraft: Aircraft) => void;
    onDelete: (aircraft: Aircraft) => void;
}

export function AircraftsTable({
    aircrafts,
    loading,
    canManage,
    onEdit,
    onDelete,
}: AircraftsTableProps) {
    if (loading) {
        return (
            <Paper withBorder p="xl" radius="md">
                <Group justify="center">
                    <Loader size="sm" />
                    <Text size="sm" c="dimmed">
                        Loading aircrafts...
                    </Text>
                </Group>
            </Paper>
        );
    }

    if (aircrafts.length === 0) {
        return (
            <Paper withBorder p="xl" radius="md">
                <Text ta="center" c="dimmed">
                    No aircrafts match your search criteria.
                </Text>
            </Paper>
        );
    }

    return (
        <Paper withBorder radius="md" style={{ overflowX: 'auto' }}>
            <Table striped highlightOnHover verticalSpacing="sm">
                <Table.Thead>
                    <Table.Tr>
                        <Table.Th>Registration</Table.Th>
                        <Table.Th>Model</Table.Th>
                        <Table.Th>Year</Table.Th>
                        <Table.Th>Flight Hours</Table.Th>
                        <Table.Th>Last Inspection</Table.Th>
                        <Table.Th>Status</Table.Th>
                        {canManage && <Table.Th ta="right">Actions</Table.Th>}
                    </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                    {aircrafts.map((item) => (
                        <Table.Tr key={item.id}>
                            <Table.Td fw={600}>{item.registrationNumber}</Table.Td>
                            <Table.Td>{item.modelName}</Table.Td>
                            <Table.Td>{item.manufactureYear}</Table.Td>
                            <Table.Td>{item.totalFlightHours.toLocaleString('en-US')} hrs</Table.Td>
                            <Table.Td>
                                {new Date(item.lastInspectionDate).toLocaleDateString('en-GB')}
                            </Table.Td>
                            <Table.Td>
                                <Badge color={item.isAirWorthy ? 'green' : 'red'} variant="light">
                                    {item.isAirWorthy ? 'Airworthy' : 'Grounded / Maintenance'}
                                </Badge>
                            </Table.Td>
                            {canManage && (
                                <Table.Td>
                                    <Group gap="xs" justify="flex-end">
                                        <ActionIcon
                                            variant="subtle"
                                            color="blue"
                                            aria-label="Edit aircraft"
                                            onClick={() => onEdit(item)}
                                        >
                                            <IconEdit size={16} />
                                        </ActionIcon>
                                        <ActionIcon
                                            variant="subtle"
                                            color="red"
                                            aria-label="Delete aircraft"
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