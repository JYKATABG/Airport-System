import { useEffect, useMemo, useState } from 'react';
import {
    Button,
    Group,
    Modal,
    Select,
    Stack,
    Text,
    TextInput,
} from '@mantine/core';
import { useForm } from '@mantine/form';
import { aircraftsApi } from '../../aircrafts/api/aircraftsApi';
import type { Aircraft } from '../../aircrafts/types/aircraft.types';
import { normalizeTicketStatus } from '../hooks/useTickets';
import type { Ticket, TicketCreateDto, TicketUpdateDto } from '../types/ticket.types';
import type { FlightSchedule } from '../../flightSchedule/types/flightSchedule.types';
import { flightSchedulesApi } from '../../flightSchedule/api/flightSchedulesApi';

interface TicketFormModalProps {
    opened: boolean;
    ticket: Ticket | null;
    loading?: boolean;
    onClose: () => void;
    onCreate: (values: TicketCreateDto) => Promise<boolean>;
    onUpdate: (id: number, values: TicketUpdateDto) => Promise<boolean>;
}

const STATUS_EDIT_OPTIONS = [
    { value: '0', label: 'Booked' },
    { value: '1', label: 'Cancelled' },
    { value: '2', label: 'Checked In' },
];

export function TicketFormModal({
    opened,
    ticket,
    loading = false,
    onClose,
    onCreate,
    onUpdate,
}: TicketFormModalProps) {
    const isEdit = Boolean(ticket);
    const [aircrafts, setAircrafts] = useState<Aircraft[]>([]);
    const [flights, setFlights] = useState<FlightSchedule[]>([]);

    useEffect(() => {
        if (!opened || isEdit) return;
        let active = true;

        Promise.all([
            aircraftsApi.getAll({ pageNumber: 1, pageSize: 100 }),
            flightSchedulesApi.getAll(),
        ])
            .then(([aircraftRes, flightRes]) => {
                if (!active) return;
                const acList: Aircraft[] = Array.isArray(aircraftRes)
                    ? aircraftRes
                    : (aircraftRes.items ?? []);
                const flList: FlightSchedule[] = Array.isArray(flightRes) ? flightRes : [];

                setAircrafts(acList);
                setFlights(flList);
            })
            .catch(() => {
                if (!active) return;
                setAircrafts([]);
                setFlights([]);
            });

        return () => {
            active = false;
        };
    }, [opened, isEdit]);

    const form = useForm({
        initialValues: {
            aircraftId: '',
            flightScheduleId: '',
            seatNumber: '',
            status: 'Booked',
        },
        validate: {
            aircraftId: (v, values) => {
                if (isEdit) return null;
                if (!v && !values.flightScheduleId) {
                    return 'Please select an aircraft or flight.';
                }
                return null;
            },
            flightScheduleId: (v) => {
                if (isEdit) return null;
                return !v || Number(v) < 1 ? 'Please select a flight for this aircraft.' : null;
            },
            seatNumber: (v) =>
                !/^[0-9]{1,3}[A-Za-z]$/.test(v.trim())
                    ? 'Seat number must look like 12A (1–3 digits + 1 letter).'
                    : null,
            status: (v) => (!v ? 'Please select a status.' : null),
        },
    });

    useEffect(() => {
        if (!opened) return;
        if (ticket) {
            const normalized = normalizeTicketStatus(ticket.status);
            const statusCode =
                normalized === 'Cancelled' ? '1' : normalized === 'CheckedIn' ? '2' : '0';

            form.setValues({
                aircraftId: '',
                flightScheduleId: String(ticket.flightScheduleId),
                seatNumber: ticket.seatNumber,
                status: statusCode,
            });
        } else {
            form.reset();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [ticket, opened]);

    const aircraftOptions = useMemo(
        () =>
            aircrafts.map((a) => ({
                value: String(a.id),
                label: `${a.registrationNumber} — ${a.modelName}`,
            })),
        [aircrafts]
    );

    const filteredFlights = useMemo(() => {
        if (!form.values.aircraftId) return flights;
        return flights.filter((f) => String(f.aircraftId) === form.values.aircraftId);
    }, [flights, form.values.aircraftId]);

    const flightOptions = useMemo(
        () =>
            filteredFlights.map((f) => ({
                value: String(f.id),
                label: `${f.flightNumber} (${f.departureAirport} → ${f.arrivalAirport}) • Aircraft #${f.aircraftId}`,
            })),
        [filteredFlights]
    );

    const selectedFlight = useMemo(
        () => flights.find((f) => String(f.id) === form.values.flightScheduleId),
        [flights, form.values.flightScheduleId]
    );

    const handleAircraftChange = (value: string | null) => {
        const nextAircraftId = value ?? '';
        form.setFieldValue('aircraftId', nextAircraftId);
        if (nextAircraftId) {
            const matching = flights.filter((f) => String(f.aircraftId) === nextAircraftId);
            if (matching.length === 1) {
                form.setFieldValue('flightScheduleId', String(matching[0].id));
            } else {
                form.setFieldValue('flightScheduleId', '');
            }
        }
    };

    const handleSubmit = async (values: typeof form.values) => {
        const normalizedSeat = values.seatNumber.trim().toUpperCase();

        if (isEdit && ticket) {
            const payload: TicketUpdateDto = {
                seatNumber: normalizedSeat,
                status: Number(values.status) as TicketUpdateDto['status'],
            };
            const ok = await onUpdate(ticket.id, payload);
            if (ok) onClose();
            return;
        }

        const payload: TicketCreateDto = {
            flightScheduleId: Number(values.flightScheduleId),
            seatNumber: normalizedSeat,
        };
        const ok = await onCreate(payload);
        if (ok) onClose();
    };

    return (
        <Modal
            opened={opened}
            onClose={onClose}
            title={isEdit ? `Edit Ticket #${ticket?.id}` : 'Create Ticket for Aircraft'}
            centered
            size="md"
        >
            <form onSubmit={form.onSubmit(handleSubmit)}>
                <Stack gap="sm">
                    {!isEdit ? (
                        <>
                            <Select
                                label="Aircraft"
                                placeholder="Select aircraft"
                                data={aircraftOptions}
                                searchable
                                clearable
                                {...form.getInputProps('aircraftId')}
                                onChange={handleAircraftChange}
                            />

                            <Select
                                label="Flight Schedule"
                                placeholder={
                                    flightOptions.length > 0
                                        ? 'Select flight'
                                        : 'No flights found for selected aircraft'
                                }
                                data={flightOptions}
                                searchable
                                nothingFoundMessage="No matching flights"
                                required
                                {...form.getInputProps('flightScheduleId')}
                            />

                            {selectedFlight && (
                                <Text size="sm" c="dimmed">
                                    Departure: {new Date(selectedFlight.departureTime).toLocaleString('en-GB')} • Price:{' '}
                                    <Text span fw={600} c="inherit">
                                        {Number(selectedFlight.ticketPrice).toFixed(2)} €
                                    </Text>
                                </Text>
                            )}
                        </>
                    ) : (
                        <Select
                            label="Status"
                            data={STATUS_EDIT_OPTIONS}
                            required
                            {...form.getInputProps('status')}
                        />
                    )}

                    <TextInput
                        label="Seat Number"
                        placeholder="12A"
                        maxLength={4}
                        required
                        {...form.getInputProps('seatNumber')}
                    />

                    <Group justify="flex-end" mt="md">
                        <Button variant="default" onClick={onClose} disabled={loading}>
                            Cancel
                        </Button>
                        <Button type="submit" loading={loading}>
                            {isEdit ? 'Save Changes' : 'Create Ticket'}
                        </Button>
                    </Group>
                </Stack>
            </form>
        </Modal>
    );
}