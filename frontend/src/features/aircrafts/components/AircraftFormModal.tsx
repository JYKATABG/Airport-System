import { useEffect } from 'react';
import { Button, Group, Modal, NumberInput, Stack, Switch, TextInput } from '@mantine/core';
import { useForm } from '@mantine/form';
import type { Aircraft, AircraftCreateDto } from '../types/aircraft.types';

interface AircraftFormModalProps {
    opened: boolean;
    aircraft: Aircraft | null;
    loading?: boolean;
    onClose: () => void;
    onSubmit: (values: AircraftCreateDto) => Promise<boolean>;
}

export function AircraftFormModal({
    opened,
    aircraft,
    loading = false,
    onClose,
    onSubmit,
}: AircraftFormModalProps) {
    const isEdit = Boolean(aircraft);

    const form = useForm<AircraftCreateDto>({
        initialValues: {
            registrationNumber: '',
            modelName: '',
            totalFlightHours: 0,
            manufactureYear: new Date().getFullYear(),
            lastInspectionDate: new Date().toISOString().slice(0, 10),
            isAirWorthy: true,
        },
        validate: {
            registrationNumber: (v) =>
                v.trim().length < 3 ? 'Enter a valid registration (e.g. LZ-BGA).' : null,
            modelName: (v) => (v.trim().length < 2 ? 'Enter an aircraft model.' : null),
            manufactureYear: (v) =>
                v < 1950 || v > new Date().getFullYear() + 1 ? 'Invalid manufacture year.' : null,
            totalFlightHours: (v) =>
                v < 0 ? 'Flight hours cannot be negative.' : null,
        },
    });

    useEffect(() => {
        if (aircraft) {
            form.setValues({
                registrationNumber: aircraft.registrationNumber,
                modelName: aircraft.modelName,
                totalFlightHours: aircraft.totalFlightHours,
                manufactureYear: aircraft.manufactureYear,
                lastInspectionDate: aircraft.lastInspectionDate.slice(0, 10),
                isAirWorthy: aircraft.isAirWorthy,
            });
        } else {
            form.reset();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [aircraft, opened]);

    const handleFormSubmit = async (values: AircraftCreateDto) => {
        const payload: AircraftCreateDto = {
            ...values,
            registrationNumber: values.registrationNumber.trim().toUpperCase(),
            modelName: values.modelName.trim(),
            lastInspectionDate: new Date(values.lastInspectionDate).toISOString(),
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
            title={
                isEdit
                    ? `Edit Aircraft (${aircraft?.registrationNumber})`
                    : 'Add New Aircraft'
            }
            centered
        >
            <form onSubmit={form.onSubmit(handleFormSubmit)}>
                <Stack gap="sm">
                    <TextInput
                        label="Registration Number"
                        placeholder="LZ-BGA"
                        required
                        {...form.getInputProps('registrationNumber')}
                    />
                    <TextInput
                        label="Model"
                        placeholder="Boeing 737-800"
                        required
                        {...form.getInputProps('modelName')}
                    />
                    <Group grow>
                        <NumberInput
                            label="Manufacture Year"
                            min={1950}
                            max={new Date().getFullYear() + 1}
                            required
                            {...form.getInputProps('manufactureYear')}
                        />
                        <NumberInput
                            label="Total Flight Hours"
                            min={0}
                            decimalScale={1}
                            required
                            {...form.getInputProps('totalFlightHours')}
                        />
                    </Group>
                    <TextInput
                        type="date"
                        label="Last Inspection Date"
                        required
                        {...form.getInputProps('lastInspectionDate')}
                    />
                    <Switch
                        mt="xs"
                        label="Airworthy"
                        {...form.getInputProps('isAirWorthy', { type: 'checkbox' })}
                    />
                    <Group justify="flex-end" mt="md">
                        <Button variant="default" onClick={onClose} disabled={loading}>
                            Cancel
                        </Button>
                        <Button type="submit" loading={loading}>
                            {isEdit ? 'Save Changes' : 'Create'}
                        </Button>
                    </Group>
                </Stack>
            </form>
        </Modal>
    );
}