import { useCallback, useEffect, useMemo, useState } from 'react';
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

function extractRowNumber(seatCode: string): number {
    const match = seatCode.trim().toUpperCase().match(/^(\d+)[A-F]$/);
    return match ? Number(match[1]) : 0;
}

function resolveFlightRows(flight: FlightSchedule | null, propRows?: number): number {
    if (typeof propRows === 'number' && propRows > 0) return propRows;
    if (!flight) return 12;

    const rawFlight = flight as FlightSchedule & {
        totalSeats?: number;
        seatCount?: number;
        aircraftTotalSeats?: number;
        capacity?: number;
    };
    const seats =
        rawFlight.aircraftTotalSeats ??
        rawFlight.totalSeats ??
        rawFlight.seatCount ??
        rawFlight.capacity;
    if (typeof seats === 'number' && seats > 0) {
        return Math.max(12, Math.ceil(seats / 6));
    }
    return 12;
}

export function AdminFlightSeatsModal({
    opened,
    flight,
    onClose,
    rows,
}: AdminFlightSeatsModalProps) {
    const [occupiedSeats, setOccupiedSeats] = useState<string[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const loadSeats = useCallback(async (flightId: number) => {
        setLoading(true);
        setError(null);
        try {
            const raw = await ticketsApi.getOccupiedSeats(flightId);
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

    const effectiveRows = useMemo(() => {
        const base = resolveFlightRows(flight, rows);
        const maxOccupiedRow = Math.max(0, ...occupiedSeats.map((s) => extractRowNumber(s)));
        return Math.max(base, maxOccupiedRow, 12);
    }, [flight, rows, occupiedSeats]);

    const totalSeats = effectiveRows * 6;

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
                            rows={effectiveRows}
                            occupiedSeats={occupiedSeats}
                            readOnly
                        />
                    )}
                </Stack>
            )}
        </Modal>
    );
}