import { useCallback, useEffect, useState } from 'react';
import {
    ActionIcon,
    Alert,
    Badge,
    Group,
    Loader,
    Modal,
    Stack,
    Text,
} from '@mantine/core';
import { IconAlertCircle, IconRefresh } from '@tabler/icons-react';
import { AircraftSeatMap } from '../../../components/AircraftSeatMap';
import { formatApiError } from '../../../utils/apiError';
import { ticketsApi } from '../../tickets/api/ticketsApi';
import type { FlightSchedule } from '../types/flightSchedule.types';

interface AdminFlightSeatsModalProps {
    opened: boolean;
    flight: FlightSchedule | null;
    onClose: () => void;
    rows?: number;
}

const API_BASE_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:5027';

async function fetchOccupiedSeats(flightScheduleId: number): Promise<string[]> {
    const apiWithOccupied = ticketsApi as typeof ticketsApi & {
        getOccupiedSeats?: (id: number) => Promise<string[]>;
    };

    if (typeof apiWithOccupied.getOccupiedSeats === 'function') {
        return apiWithOccupied.getOccupiedSeats(flightScheduleId);
    }

    const res = await fetch(
        `${API_BASE_URL}/api/Ticket/occupied-seats?flightScheduleId=${flightScheduleId}`
    );
    if (!res.ok) {
        throw new Error((await res.text()) || `HTTP ${res.status}`);
    }
    const data = (await res.json()) as unknown;
    return Array.isArray(data) ? data.map((s) => String(s)) : [];
}

export function AdminFlightSeatsModal({
    opened,
    flight,
    onClose,
    rows = 12,
}: AdminFlightSeatsModalProps) {
    const [occupiedSeats, setOccupiedSeats] = useState<string[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const loadSeats = useCallback(async (flightId: number) => {
        setLoading(true);
        setError(null);
        try {
            const raw = await fetchOccupiedSeats(flightId);
            const normalized = Array.from(
                new Set(raw.map((s) => String(s).trim().toUpperCase()).filter(Boolean))
            );
            setOccupiedSeats(normalized);
        } catch (err) {
            setOccupiedSeats([]);
            setError(formatApiError(err, 'Could not load seats for this flight.'));
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        if (!opened || !flight) return;
        void loadSeats(flight.id);
    }, [opened, flight, loadSeats]);

    const totalSeats = rows * 6;

    return (
        <Modal
            opened={opened}
            onClose={onClose}
            title={
                flight
                    ? `Cabin Occupancy · ${flight.flightNumber} (${flight.departureAirport} → ${flight.arrivalAirport})`
                    : 'Cabin Occupancy'
            }
            size="lg"
            radius="lg"
            centered
        >
            {flight && (
                <Stack gap="md">
                    <Group justify="space-between" wrap="wrap">
                        <Text size="sm" c="dimmed">
                            Departure:{' '}
                            <Text span fw={600}>
                                {new Date(flight.departureTime).toLocaleString('en-GB')}
                            </Text>
                        </Text>

                        <Group gap="xs">
                            <Badge variant="light" color="red">
                                Occupied: {occupiedSeats.length}
                            </Badge>
                            <Badge variant="light" color="gray">
                                Free: {Math.max(0, totalSeats - occupiedSeats.length)} / {totalSeats}
                            </Badge>
                            <ActionIcon
                                variant="default"
                                size="md"
                                radius="md"
                                aria-label="Refresh seat occupancy"
                                onClick={() => void loadSeats(flight.id)}
                            >
                                <IconRefresh size={15} />
                            </ActionIcon>
                        </Group>
                    </Group>

                    {error && (
                        <Alert icon={<IconAlertCircle size={16} />} color="red" radius="md">
                            {error}
                        </Alert>
                    )}

                    {loading ? (
                        <Group justify="center" py="xl">
                            <Loader size="sm" />
                            <Text size="sm" c="dimmed">
                                Loading seat map...
                            </Text>
                        </Group>
                    ) : (
                        <AircraftSeatMap
                            rows={rows}
                            occupiedSeats={occupiedSeats}
                            readOnly
                        />
                    )}
                </Stack>
            )}
        </Modal>
    );
}