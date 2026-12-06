import { useEffect, useMemo, useState } from 'react';
import {
    Button,
    Checkbox,
    Group,
    Modal,
    NumberInput,
    Select,
    Stack,
    Textarea,
    TextInput,
} from '@mantine/core';
import { useForm } from '@mantine/form';
import { aircraftsApi } from '../../aircrafts/api/aircraftsApi';
import type { Aircraft } from '../../aircrafts/types/aircraft.types';
import type {
    MaintenanceLog,
    MaintenanceLogCreateDto,
} from '../types/maintenanceLog.types';

interface MaintenanceLogFormModalProps {
    opened: boolean;
    log: MaintenanceLog | null;
    existingLogs: MaintenanceLog[];
    loading?: boolean;
    onClose: () => void;
    onSubmit: (values: MaintenanceLogCreateDto) => Promise<boolean>;
}

function toDatetimeLocalValue(isoString?: string): string {
    const date = isoString ? new Date(isoString) : new Date();
    if (Number.isNaN(date.getTime())) return '';
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function MaintenanceLogFormModal({
    opened,
    log,
    existingLogs,
    loading = false,
    onClose,
    onSubmit,
}: MaintenanceLogFormModalProps) {
    const isEdit = Boolean(log);
    const [aircraftOptions, setAircraftOptions] = useState<Array<{ value: string; label: string }>>([]);

    const technicianOptions = useMemo(() => {
        const uniqueNames = new Set<string>();

        for (const item of existingLogs) {
            const name = item.technicianName?.trim();
            if (name) {
                uniqueNames.add(name);
            }
        }

        if (log?.technicianName?.trim()) {
            uniqueNames.add(log.technicianName.trim());
        }

        return Array.from(uniqueNames)
            .sort((a, b) => a.localeCompare(b))
            .map((name) => ({
                value: name,
                label: name,
            }));
    }, [existingLogs, log]);

    useEffect(() => {
        if (!opened) return;
        let active = true;
        aircraftsApi
            .getAll({ pageNumber: 1, pageSize: 100 })
            .then((res) => {
                if (!active) return;
                const list: Aircraft[] = Array.isArray(res) ? res : (res.items ?? []);
                setAircraftOptions(
                    list.map((a) => ({
                        value: String(a.id),
                        label: `${a.registrationNumber} — ${a.modelName}`,
                    }))
                );
            })
            .catch(() => {
                if (active) setAircraftOptions([]);
            });
        return () => {
            active = false;
        };
    }, [opened]);

    const form = useForm({
        initialValues: {
            aircraftId: '',
            technicianName: '',
            workDescription: '',
            costUsd: 250,
            loggedAt: toDatetimeLocalValue(),
            isCriticalRepair: false,
        },
        validate: {
            aircraftId: (v) => (!v || Number(v) < 1 ? 'Please select an aircraft.' : null),
            technicianName: (v) => {
                const len = v.trim().length;
                if (len < 2 || len > 100) {
                    return 'Please select a technician.';
                }
                return null;
            },
            workDescription: (v) => {
                const len = v.trim().length;
                if (len < 15 || len > 500) {
                    return 'Work description must be between 15 and 500 characters.';
                }
                return null;
            },
            costUsd: (v) => (v <= 0 ? 'Cost must be greater than zero.' : null),
            loggedAt: (v) => {
                if (!v) return 'Date and time are required.';
                if (new Date(v).getTime() > Date.now()) {
                    return 'Maintenance log date cannot be in the future.';
                }
                return null;
            },
        },
    });

    useEffect(() => {
        if (!opened) return;
        if (log) {
            form.setValues({
                aircraftId: String(log.aircraftId),
                technicianName: log.technicianName,
                workDescription: log.workDescription,
                costUsd: log.costUsd,
                loggedAt: toDatetimeLocalValue(log.loggedAt),
                isCriticalRepair: log.isCriticalRepair,
            });
        } else {
            form.reset();
            form.setFieldValue('loggedAt', toDatetimeLocalValue());
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [log, opened]);

    const handleSubmit = async (values: typeof form.values) => {
        const payload: MaintenanceLogCreateDto = {
            aircraftId: Number(values.aircraftId),
            technicianName: values.technicianName.trim(),
            workDescription: values.workDescription.trim(),
            costUsd: Number(values.costUsd),
            loggedAt: new Date(values.loggedAt).toISOString(),
            isCriticalRepair: values.isCriticalRepair,
        };

        const ok = await onSubmit(payload);
        if (ok) {
            onClose();
        }
    };

    return (
        <Modal
            opened={opened}
            onClose={onClose}
            title={isEdit ? `Edit Maintenance Log #${log?.id}` : 'New Maintenance Log'}
            centered
            size="md"
        >
            <form onSubmit={form.onSubmit(handleSubmit)}>
                <Stack gap="sm">
                    <Select
                        label="Aircraft"
                        placeholder="Select aircraft"
                        data={aircraftOptions}
                        searchable
                        required
                        {...form.getInputProps('aircraftId')}
                    />

                    <Select
                        label="Technician"
                        placeholder={
                            technicianOptions.length > 0
                                ? 'Select technician'
                                : 'No existing technicians found'
                        }
                        data={technicianOptions}
                        searchable
                        nothingFoundMessage="No matching technician"
                        required
                        {...form.getInputProps('technicianName')}
                    />

                    <Textarea
                        label="Work Description"
                        placeholder="Describe completed inspection or repair (min. 15 characters)..."
                        minRows={3}
                        required
                        {...form.getInputProps('workDescription')}
                    />

                    <Group grow>
                        <NumberInput
                            label="Cost (USD)"
                            min={0.01}
                            step={10}
                            decimalScale={2}
                            required
                            {...form.getInputProps('costUsd')}
                        />
                        <TextInput
                            type="datetime-local"
                            label="Logged At"
                            required
                            {...form.getInputProps('loggedAt')}
                        />
                    </Group>

                    <Checkbox
                        mt="xs"
                        label="Critical repair"
                        {...form.getInputProps('isCriticalRepair', { type: 'checkbox' })}
                    />

                    <Group justify="flex-end" mt="md">
                        <Button variant="default" onClick={onClose} disabled={loading}>
                            Cancel
                        </Button>
                        <Button type="submit" loading={loading}>
                            {isEdit ? 'Save Changes' : 'Create Log'}
                        </Button>
                    </Group>
                </Stack>
            </form>
        </Modal>
    );
}