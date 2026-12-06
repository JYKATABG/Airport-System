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
            registrationNumber: (v) => (v.trim().length < 3 ? 'Въведете валидна регистрация (напр. LZ-BGA)' : null),
            modelName: (v) => (v.trim().length < 2 ? 'Въведете модел на самолета' : null),
            manufactureYear: (v) => (v < 1950 || v > new Date().getFullYear() + 1 ? 'Невалидна година' : null),
            totalFlightHours: (v) => (v < 0 ? 'Часовете не могат да са отрицателни' : null),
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
            title={isEdit ? `Редакция на самолет (${aircraft?.registrationNumber})` : 'Добавяне на нов самолет'}
            centered
        >
            <form onSubmit={form.onSubmit(handleFormSubmit)}>
                <Stack gap="sm">
                    <TextInput
                        label="Регистрационен номер"
                        placeholder="LZ-BGA"
                        required
                        {...form.getInputProps('registrationNumber')}
                    />
                    <TextInput
                        label="Модел"
                        placeholder="Boeing 737-800"
                        required
                        {...form.getInputProps('modelName')}
                    />
                    <Group grow>
                        <NumberInput
                            label="Година на производство"
                            min={1950}
                            max={new Date().getFullYear() + 1}
                            required
                            {...form.getInputProps('manufactureYear')}
                        />
                        <NumberInput
                            label="Летателни часове"
                            min={0}
                            decimalScale={1}
                            required
                            {...form.getInputProps('totalFlightHours')}
                        />
                    </Group>
                    <TextInput
                        type="date"
                        label="Последна техническа инспекция"
                        required
                        {...form.getInputProps('lastInspectionDate')}
                    />
                    <Switch
                        mt="xs"
                        label="Годен за полет (Airworthy)"
                        {...form.getInputProps('isAirWorthy', { type: 'checkbox' })}
                    />
                    <Group justify="flex-end" mt="md">
                        <Button variant="default" onClick={onClose} disabled={loading}>
                            Отказ
                        </Button>
                        <Button type="submit" loading={loading}>
                            {isEdit ? 'Запази промените' : 'Създай'}
                        </Button>
                    </Group>
                </Stack>
            </form>
        </Modal>
    );
}