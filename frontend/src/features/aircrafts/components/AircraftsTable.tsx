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
                        Зареждане на самолетите...
                    </Text>
                </Group>
            </Paper>
        );
    }

    if (aircrafts.length === 0) {
        return (
            <Paper withBorder p="xl" radius="md">
                <Text ta="center" c="dimmed">
                    Няма намерени самолети по зададените критерии.
                </Text>
            </Paper>
        );
    }

    return (
        <Paper withBorder radius="md" style={{ overflowX: 'auto' }}>
            <Table striped highlightOnHover verticalSpacing="sm">
                <Table.Thead>
                    <Table.Tr>
                        <Table.Th>Регистрация</Table.Th>
                        <Table.Th>Модел</Table.Th>
                        <Table.Th>Година</Table.Th>
                        <Table.Th>Летателни часове</Table.Th>
                        <Table.Th>Последна инспекция</Table.Th>
                        <Table.Th>Статус</Table.Th>
                        {canManage && <Table.Th ta="right">Действия</Table.Th>}
                    </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                    {aircrafts.map((item) => (
                        <Table.Tr key={item.id}>
                            <Table.Td fw={600}>{item.registrationNumber}</Table.Td>
                            <Table.Td>{item.modelName}</Table.Td>
                            <Table.Td>{item.manufactureYear}</Table.Td>
                            <Table.Td>{item.totalFlightHours.toLocaleString('bg-BG')} ч.</Table.Td>
                            <Table.Td>{new Date(item.lastInspectionDate).toLocaleDateString('bg-BG')}</Table.Td>
                            <Table.Td>
                                <Badge color={item.isAirWorthy ? 'green' : 'red'} variant="light">
                                    {item.isAirWorthy ? 'Годен за полет' : 'Спрян / За ремонт'}
                                </Badge>
                            </Table.Td>
                            {canManage && (
                                <Table.Td>
                                    <Group gap="xs" justify="flex-end">
                                        <ActionIcon
                                            variant="subtle"
                                            color="blue"
                                            aria-label="Редактирай"
                                            onClick={() => onEdit(item)}
                                        >
                                            <IconEdit size={16} />
                                        </ActionIcon>
                                        <ActionIcon
                                            variant="subtle"
                                            color="red"
                                            aria-label="Изтрий"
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