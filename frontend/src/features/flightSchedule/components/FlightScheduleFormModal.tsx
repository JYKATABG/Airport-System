import { useEffect, useState } from 'react';
import {
    Button,
    Group,
    Modal,
    NumberInput,
    Select,
    Stack,
    TextInput,
} from '@mantine/core';
import { useForm } from '@mantine/form';
import { aircraftsApi } from '../../aircrafts/api/aircraftsApi';
import type { Aircraft } from '../../aircrafts/types/aircraft.types';
import type {
    FlightSchedule,
    FlightScheduleCreateDto,
} from '../types/flightSchedule.types';

interface FlightScheduleFormModalProps {
    opened: boolean;
    schedule: FlightSchedule | null;
    loading?: boolean;
    onClose: () => void;
    onSubmit: (values: FlightScheduleCreateDto) => Promise<boolean>;
}

function toDatetimeLocalValue(isoString?: string): string {
    const date = isoString ? new Date(isoString) : new Date(Date.now() + 2 * 60 * 60 * 1000);
    if (Number.isNaN(date.getTime())) return '';
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function FlightScheduleFormModal({
    opened,
    schedule,
    loading = false,
    onClose,
    onSubmit,
}: FlightScheduleFormModalProps) {
    const isEdit = Boolean(schedule);
    const [aircraftOptions, setAircraftOptions] = useState<Array<{ value: string; label: string }>>([]);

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
            flightNumber: '',
            aircraftId: '',
            departureAirport: '',
            arrivalAirport: '',
            departureTime: toDatetimeLocalValue(),
            estimatedDurationMinutes: 120,
            ticketPrice: 99,
        },
        validate: {
            flightNumber: (v) =>
                !/^[A-Z]{2,3}-[A-Z0-9]{1,5}$/.test(v.trim().toUpperCase())
                    ? 'Flight number must follow a code-number format (e.g. LZ-101 or LZ-ABC).'
                    : null,
            aircraftId: (v) => (!v || Number(v) < 1 ? 'Please select a valid aircraft.' : null),
            departureAirport: (v) =>
                !/^[A-Z]{3}$/.test(v.trim().toUpperCase()) ? 'Must be a 3-letter IATA code (e.g. SOF).' : null,
            arrivalAirport: (v, values) => {
                const arr = v.trim().toUpperCase();
                const dep = values.departureAirport.trim().toUpperCase();
                if (!/^[A-Z]{3}$/.test(arr)) return 'Must be a 3-letter IATA code (e.g. FCO).';
                if (arr === dep) return 'Departure and arrival airports cannot be the same.';
                return null;
            },
            departureTime: (v) => (!v ? 'Departure time is required.' : null),
            estimatedDurationMinutes: (v) =>
                v < 15 || v > 1440 ? 'Duration must be between 15 and 1440 minutes.' : null,
            ticketPrice: (v) => (v <= 0 ? 'Ticket price must be greater than zero.' : null),
        },
    });

    useEffect(() => {
        if (!opened) return;
        if (schedule) {
            form.setValues({
                flightNumber: schedule.flightNumber,
                aircraftId: String(schedule.aircraftId),
                departureAirport: schedule.departureAirport,
                arrivalAirport: schedule.arrivalAirport,
                departureTime: toDatetimeLocalValue(schedule.departureTime),
                estimatedDurationMinutes: schedule.estimatedDurationMinutes,
                ticketPrice: schedule.ticketPrice,
            });
        } else {
            form.reset();
            form.setFieldValue('departureTime', toDatetimeLocalValue());
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [schedule, opened]);

    const handleSubmit = async (values: typeof form.values) => {
        const payload: FlightScheduleCreateDto = {
            flightNumber: values.flightNumber.trim().toUpperCase(),
            aircraftId: Number(values.aircraftId),
            departureAirport: values.departureAirport.trim().toUpperCase(),
            arrivalAirport: values.arrivalAirport.trim().toUpperCase(),
            departureTime: new Date(values.departureTime).toISOString(),
            estimatedDurationMinutes: Number(values.estimatedDurationMinutes),
            ticketPrice: Number(values.ticketPrice),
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
            title={isEdit ? `Edit Flight ${schedule?.flightNumber}` : 'New Flight Schedule'}
            centered
            size="md"
        >
            <form onSubmit={form.onSubmit(handleSubmit)}>
                <Stack gap="sm">
                    <Group grow>
                        <TextInput
                            label="Flight Number"
                            placeholder="LZ-101"
                            maxLength={9}
                            required
                            {...form.getInputProps('flightNumber')}
                        />
                        <Select
                            label="Aircraft"
                            placeholder="Select aircraft"
                            data={aircraftOptions}
                            searchable
                            required
                            {...form.getInputProps('aircraftId')}
                        />
                    </Group>

                    <Group grow>
                        <TextInput
                            label="Departure Airport (IATA)"
                            placeholder="SOF"
                            maxLength={3}
                            required
                            {...form.getInputProps('departureAirport')}
                        />
                        <TextInput
                            label="Arrival Airport (IATA)"
                            placeholder="FCO"
                            maxLength={3}
                            required
                            {...form.getInputProps('arrivalAirport')}
                        />
                    </Group>

                    <TextInput
                        type="datetime-local"
                        label="Departure Time"
                        required
                        {...form.getInputProps('departureTime')}
                    />

                    <Group grow>
                        <NumberInput
                            label="Duration (minutes)"
                            min={15}
                            max={1440}
                            required
                            {...form.getInputProps('estimatedDurationMinutes')}
                        />
                        <NumberInput
                            label="Ticket Price (€)"
                            min={0.01}
                            step={1}
                            decimalScale={2}
                            required
                            {...form.getInputProps('ticketPrice')}
                        />
                    </Group>

                    <Group justify="flex-end" mt="md">
                        <Button variant="default" onClick={onClose} disabled={loading}>
                            Cancel
                        </Button>
                        <Button type="submit" loading={loading}>
                            {isEdit ? 'Save Changes' : 'Add Flight'}
                        </Button>
                    </Group>
                </Stack>
            </form>
        </Modal>
    );
}