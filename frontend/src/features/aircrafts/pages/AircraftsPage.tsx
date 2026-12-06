import { useState } from 'react';
import {
    Alert,
    Button,
    Group,
    Pagination,
    Select,
    Stack,
    TextInput,
    Title,
} from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import { IconAlertCircle, IconPlus, IconSearch } from '@tabler/icons-react';
import { useAuth } from '../../../auth/AuthContext';
import { AircraftFormModal } from '../components/AircraftFormModal';
import { AircraftsTable } from '../components/AircraftsTable';
import { useAircrafts } from '../hooks/useAircrafts';
import type { Aircraft, AircraftCreateDto } from '../types/aircraft.types';
import { ConfirmModal } from '../../../ui/ConfirmModal';

export function AircraftsPage() {
    const { isAdmin } = useAuth();
    const {
        aircrafts,
        totalCount,
        params,
        setParams,
        loading,
        submitting,
        error,
        createAircraft,
        updateAircraft,
        deleteAircraft,
    } = useAircrafts({ pageNumber: 1, pageSize: 10 });

    const [formOpened, { open: openForm, close: closeForm }] = useDisclosure(false);
    const [editingAircraft, setEditingAircraft] = useState<Aircraft | null>(null);
    const [deletingAircraft, setDeletingAircraft] = useState<Aircraft | null>(null);

    const pageSize = params.pageSize ?? 10;
    const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

    const handleOpenCreate = () => {
        setEditingAircraft(null);
        openForm();
    };

    const handleOpenEdit = (aircraft: Aircraft) => {
        setEditingAircraft(aircraft);
        openForm();
    };

    const handleFormSubmit = async (values: AircraftCreateDto): Promise<boolean> => {
        if (editingAircraft) {
            return updateAircraft(editingAircraft.id, values);
        }
        return createAircraft(values);
    };

    const handleConfirmDelete = async () => {
        if (!deletingAircraft) return;
        const ok = await deleteAircraft(deletingAircraft.id);
        if (ok) {
            setDeletingAircraft(null);
        }
    };

    return (
        <Stack gap="md">
            <Group justify="space-between" align="center">
                <Title order={2}>Управление на самолети</Title>
                {isAdmin && (
                    <Button leftSection={<IconPlus size={16} />} onClick={handleOpenCreate}>
                        Добави самолет
                    </Button>
                )}
            </Group>

            <Group>
                <TextInput
                    placeholder="Търси по регистрация или модел..."
                    leftSection={<IconSearch size={16} />}
                    value={params.search ?? ''}
                    onChange={(e) =>
                        setParams((prev) => ({
                            ...prev,
                            search: e.currentTarget.value,
                            pageNumber: 1,
                        }))
                    }
                    style={{ flex: 1, minWidth: 240 }}
                />

                <Select
                    placeholder="Всички статуси"
                    clearable
                    value={
                        params.isAirWorthy === undefined ? null : params.isAirWorthy ? 'true' : 'false'
                    }
                    onChange={(val) =>
                        setParams((prev) => ({
                            ...prev,
                            isAirWorthy: val === null ? undefined : val === 'true',
                            pageNumber: 1,
                        }))
                    }
                    data={[
                        { value: 'true', label: 'Годни за полет' },
                        { value: 'false', label: 'Спрени / За ремонт' },
                    ]}
                    w={210}
                />
            </Group>

            {error && (
                <Alert icon={<IconAlertCircle size={16} />} title="Проблем при заявката" color="red">
                    {error}
                </Alert>
            )}

            <AircraftsTable
                aircrafts={aircrafts}
                loading={loading}
                canManage={isAdmin}
                onEdit={handleOpenEdit}
                onDelete={setDeletingAircraft}
            />

            {totalPages > 1 && (
                <Group justify="flex-end">
                    <Pagination
                        total={totalPages}
                        value={params.pageNumber ?? 1}
                        onChange={(page) => setParams((prev) => ({ ...prev, pageNumber: page }))}
                    />
                </Group>
            )}

            <AircraftFormModal
                opened={formOpened}
                aircraft={editingAircraft}
                loading={submitting}
                onClose={closeForm}
                onSubmit={handleFormSubmit}
            />

            <ConfirmModal
                opened={Boolean(deletingAircraft)}
                title="Изтриване на самолет"
                message={`Сигурни ли сте, че искате да изтриете самолет ${deletingAircraft?.registrationNumber ?? ''}?`}
                loading={submitting}
                onClose={() => setDeletingAircraft(null)}
                onConfirm={handleConfirmDelete}
            />
        </Stack>
    );
}