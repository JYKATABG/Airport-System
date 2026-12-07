import { useMemo, useState } from 'react';
import {
    ActionIcon,
    Alert,
    Button,
    Group,
    Pagination,
    Select,
    Stack,
    TextInput,
    Title,
    Tooltip,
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
import { AircraftFormModal } from '../components/AircraftFormModal';
import { AircraftsTable } from '../components/AircraftsTable';
import { useAircrafts } from '../hooks/useAircrafts';
import type {
    Aircraft,
    AircraftCreateDto,
    AircraftSortBy,
} from '../types/aircraft.types';
import { ConfirmModal } from '../../../ui/ConfirmModal';

const SORT_OPTIONS: { value: AircraftSortBy; label: string }[] = [
    { value: 'registrationNumber', label: 'Registration' },
    { value: 'modelName', label: 'Model' },
    { value: 'manufactureYear', label: 'Manufacture Year' },
    { value: 'totalFlightHours', label: 'Flight Hours' },
    { value: 'lastInspectionDate', label: 'Last Inspection' },
];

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
    } = useAircrafts({
        pageNumber: 1,
        pageSize: 10,
        sortBy: 'registrationNumber',
        sortDirection: 'asc',
    });

    const [formOpened, { open: openForm, close: closeForm }] = useDisclosure(false);
    const [editingAircraft, setEditingAircraft] = useState<Aircraft | null>(null);
    const [deletingAircraft, setDeletingAircraft] = useState<Aircraft | null>(null);

    const sortBy = params.sortBy ?? 'registrationNumber';
    const sortDirection = params.sortDirection ?? 'asc';

    const filteredAndSortedAircrafts = useMemo(() => {
        const query = (params.search ?? '').trim().toLowerCase();
        const factor = sortDirection === 'asc' ? 1 : -1;

        return aircrafts
            .filter((item) => {
                if (params.isAirWorthy !== undefined && item.isAirWorthy !== params.isAirWorthy) {
                    return false;
                }
                if (!query) return true;
                return (
                    item.registrationNumber.toLowerCase().includes(query) ||
                    item.modelName.toLowerCase().includes(query)
                );
            })
            .sort((a, b) => {
                switch (sortBy) {
                    case 'modelName':
                        return a.modelName.localeCompare(b.modelName) * factor;
                    case 'manufactureYear':
                        return (a.manufactureYear - b.manufactureYear) * factor;
                    case 'totalFlightHours':
                        return (a.totalFlightHours - b.totalFlightHours) * factor;
                    case 'lastInspectionDate':
                        return (
                            (new Date(a.lastInspectionDate).getTime() -
                                new Date(b.lastInspectionDate).getTime()) *
                            factor
                        );
                    case 'registrationNumber':
                    default:
                        return a.registrationNumber.localeCompare(b.registrationNumber) * factor;
                }
            });
    }, [aircrafts, params.search, params.isAirWorthy, sortBy, sortDirection]);

    const pageSize = params.pageSize ?? 10;
    const effectiveTotal =
        (params.search ?? '').trim() || params.isAirWorthy !== undefined
            ? filteredAndSortedAircrafts.length
            : totalCount;
    const totalPages = Math.max(1, Math.ceil(effectiveTotal / pageSize));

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

    const toggleSortDirection = () => {
        setParams((prev) => ({
            ...prev,
            sortDirection: (prev.sortDirection ?? 'asc') === 'asc' ? 'desc' : 'asc',
            pageNumber: 1,
        }));
    };

    return (
        <Stack gap="md">
            <Group justify="space-between" align="center">
                <Title order={2}>Aircraft Management</Title>
                {isAdmin && (
                    <Button leftSection={<IconPlus size={16} />} onClick={handleOpenCreate}>
                        Add Aircraft
                    </Button>
                )}
            </Group>

            <Group gap="sm" wrap="wrap">
                <TextInput
                    placeholder="Search by registration or model..."
                    leftSection={<IconSearch size={16} />}
                    value={params.search ?? ''}
                    onChange={(e) => {
                        const nextValue = e.target?.value ?? '';
                        setParams((prev) => ({
                            ...prev,
                            search: nextValue,
                            pageNumber: 1,
                        }));
                    }}
                    style={{ flex: 1, minWidth: 220 }}
                />

                <Select
                    placeholder="All Statuses"
                    clearable
                    value={
                        params.isAirWorthy === undefined
                            ? null
                            : params.isAirWorthy
                                ? 'true'
                                : 'false'
                    }
                    onChange={(val) =>
                        setParams((prev) => ({
                            ...prev,
                            isAirWorthy: val === null ? undefined : val === 'true',
                            pageNumber: 1,
                        }))
                    }
                    data={[
                        { value: 'true', label: 'Airworthy' },
                        { value: 'false', label: 'Grounded / Maintenance' },
                    ]}
                    w={200}
                />

                <Select
                    value={sortBy}
                    onChange={(val) =>
                        setParams((prev) => ({
                            ...prev,
                            sortBy: (val as AircraftSortBy) ?? 'registrationNumber',
                            pageNumber: 1,
                        }))
                    }
                    data={SORT_OPTIONS}
                    w={190}
                />

                <Tooltip
                    label={
                        sortDirection === 'asc'
                            ? 'Sort: Ascending (click for Descending)'
                            : 'Sort: Descending (click for Ascending)'
                    }
                >
                    <ActionIcon
                        variant="default"
                        size="input-sm"
                        aria-label="Toggle sort direction"
                        onClick={toggleSortDirection}
                    >
                        {sortDirection === 'asc' ? (
                            <IconSortAscending size={18} />
                        ) : (
                            <IconSortDescending size={18} />
                        )}
                    </ActionIcon>
                </Tooltip>
            </Group>

            {error && (
                <Alert icon={<IconAlertCircle size={16} />} title="Request Error" color="red">
                    {error}
                </Alert>
            )}

            <AircraftsTable
                aircrafts={filteredAndSortedAircrafts}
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
                title="Delete Aircraft"
                message={`Are you sure you want to delete aircraft ${deletingAircraft?.registrationNumber ?? ''}?`}
                loading={submitting}
                onClose={() => setDeletingAircraft(null)}
                onConfirm={handleConfirmDelete}
            />
        </Stack>
    );
}