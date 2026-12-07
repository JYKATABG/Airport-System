// src/features/public/components/PassengerBookTicketModal.tsx
import { useCallback, useEffect, useState } from 'react';
import {
    Alert,
    Button,
    Group,
    Loader,
    Modal,
    Stack,
    Text,
} from '@mantine/core';
import { IconAlertCircle, IconCheck } from '@tabler/icons-react';
import { AircraftSeatMap } from './AircraftSeatMap';
import type { FlightSchedule } from '../features/flightSchedule/types/flightSchedule.types';
import type { TicketCreateDto } from '../features/tickets/types/ticket.types';
import { ticketsApi } from '../features/tickets/api/ticketsApi';
import { formatApiError } from '../utils/apiError';

interface PassengerBookTicketModalProps {
    opened: boolean;
    flight: FlightSchedule | null;
    loading: boolean;
    onClose: () => void;
    onConfirmBook: (dto: TicketCreateDto) => Promise<boolean>;
}

const API_BASE_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:5027';

async function fetchOccupiedSeatsFallback(flightScheduleId: number): Promise<string[]> {
    const response = await fetch(
        `${API_BASE_URL}/api/Ticket/occupied-seats?flightScheduleId=${flightScheduleId}`
    );
    if (!response.ok) {
        const errorText = await response.text();
        throw new Error(errorText || `HTTP ${response.status}`);
    }
    const data = (await response.json()) as unknown;
    return Array.isArray(data) ? data.map((s) => String(s)) : [];
}

export function PassengerBookTicketModal({
    opened,
    flight,
    loading,
    onClose,
    onConfirmBook,
}: PassengerBookTicketModalProps) {
    const [seatNumber, setSeatNumber] = useState('');
    const [occupiedSeats, setOccupiedSeats] = useState<string[]>([]);
    const [loadingSeats, setLoadingSeats] = useState(false);
    const [seatsError, setSeatsError] = useState<string | null>(null);
    const [formError, setFormError] = useState<string | null>(null);

    const loadOccupiedForFlight = useCallback(async (targetFlightId: number) => {
        setLoadingSeats(true);
        setSeatsError(null);

        try {
            const apiWithOccupied = ticketsApi as typeof ticketsApi & {
                getOccupiedSeats?: (id: number) => Promise<string[]>;
            };

            const rawSeats =
                typeof apiWithOccupied.getOccupiedSeats === 'function'
                    ? await apiWithOccupied.getOccupiedSeats(targetFlightId)
                    : await fetchOccupiedSeatsFallback(targetFlightId);

            const normalized = Array.isArray(rawSeats)
                ? Array.from(
                    new Set(
                        rawSeats
                            .map((seat) => String(seat).trim().toUpperCase())
                            .filter(Boolean)
                    )
                )
                : [];

            setOccupiedSeats(normalized);
        } catch (err) {
            setOccupiedSeats([]);
            setSeatsError(
                formatApiError(err, 'Could not load occupied seats for this flight.')
            );
        } finally {
            setLoadingSeats(false);
        }
    }, []);

    useEffect(() => {
        if (!opened || !flight) return;

        setSeatNumber('');
        setFormError(null);
        void loadOccupiedForFlight(flight.id);
    }, [opened, flight, loadOccupiedForFlight]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!flight) return;

        const cleanSeat = seatNumber.trim().toUpperCase();

        if (!cleanSeat) {
            setFormError('Please select an available seat from the cabin map.');
            return;
        }

        if (occupiedSeats.includes(cleanSeat)) {
            setFormError(`Seat ${cleanSeat} is already occupied.`);
            return;
        }

        setFormError(null);
        const success = await onConfirmBook({
            flightScheduleId: flight.id,
            seatNumber: cleanSeat,
        });

        if (success) {
            await loadOccupiedForFlight(flight.id);
            setSeatNumber('');
            onClose();
        } else {
            // Ако мястото междувременно е било заето (409 Conflict), опресняваме картата
            await loadOccupiedForFlight(flight.id);
        }
    };

    return (
        <Modal
            opened={opened}
            onClose={onClose}
            title={
                flight
                    ? `Select Seat · ${flight.flightNumber} (${flight.departureAirport} → ${flight.arrivalAirport})`
                    : 'Select Seat'
            }
            size="lg"
            radius="lg"
        >
            {flight && (
                <form onSubmit={handleSubmit}>
                    <Stack gap="md">
                        <Group justify="space-between">
                            <Text size="sm" c="dimmed">
                                Departure:{' '}
                                <Text span fw={600}>
                                    {new Date(flight.departureTime).toLocaleString('en-GB')}
                                </Text>
                            </Text>
                            <Text fw={700} size="md">
                                {Number(flight.ticketPrice).toFixed(2)} €
                            </Text>
                        </Group>

                        {seatsError && (
                            <Alert icon={<IconAlertCircle size={16} />} color="yellow" radius="md">
                                {seatsError}
                            </Alert>
                        )}

                        {loadingSeats ? (
                            <Group justify="center" py="md">
                                <Loader size="sm" />
                                <Text size="sm" c="dimmed">
                                    Loading seat availability...
                                </Text>
                            </Group>
                        ) : (
                            <AircraftSeatMap
                                rows={12}
                                occupiedSeats={occupiedSeats}
                                selectedSeat={seatNumber}
                                onSelectSeat={(code) => {
                                    setSeatNumber(code);
                                    setFormError(null);
                                }}
                                disabled={loading}
                            />
                        )}

                        {formError && (
                            <Alert icon={<IconAlertCircle size={16} />} color="red" radius="md">
                                {formError}
                            </Alert>
                        )}

                        <Group justify="flex-end" mt="xs">
                            <Button variant="subtle" color="gray" radius="md" onClick={onClose}>
                                Cancel
                            </Button>
                            <Button
                                type="submit"
                                radius="md"
                                loading={loading}
                                leftSection={<IconCheck size={16} />}
                            >
                                Confirm Seat {seatNumber ? `(${seatNumber})` : ''}
                            </Button>
                        </Group>
                    </Stack>
                </form>
            )}
        </Modal>
    );
}