import { useCallback, useEffect, useMemo, useState } from 'react';
import {
    Alert,
    Badge,
    Button,
    Group,
    Loader,
    Modal,
    Stack,
    Text,
} from '@mantine/core';
import { IconAlertCircle, IconCheck } from '@tabler/icons-react';
import { AircraftSeatMap } from '../../../components/AircraftSeatMap';
import { formatApiError } from '../../../utils/apiError';
import type { FlightSchedule } from '../../flightSchedule/types/flightSchedule.types';
import { ticketsApi } from '../api/ticketsApi';
import type { Ticket } from '../types/ticket.types';

interface TicketSeatModalProps {
    opened: boolean;
    mode: 'view' | 'change';
    ticket: Ticket | null;
    flight?: FlightSchedule | null;
    submitting?: boolean;
    onClose: () => void;
    onConfirmSeatChange?: (ticketId: number, newSeatNumber: string) => Promise<boolean>;
}

function extractRowNumber(seatCode?: string | null): number {
    if (!seatCode) return 0;
    const match = seatCode.trim().toUpperCase().match(/^(\d+)[A-F]$/);
    return match ? Number(match[1]) : 0;
}

function resolveFlightRows(flight?: FlightSchedule | null): number {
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

export function TicketSeatModal({
    opened,
    mode,
    ticket,
    flight,
    submitting = false,
    onClose,
    onConfirmSeatChange,
}: TicketSeatModalProps) {
    const [occupiedSeats, setOccupiedSeats] = useState<string[]>([]);
    const [selectedSeat, setSelectedSeat] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const currentSeat = (ticket?.seatNumber ?? '').trim().toUpperCase();

    const loadSeats = useCallback(async (flightScheduleId: number, ownSeat: string) => {
        setLoading(true);
        setError(null);
        try {
            const raw = await ticketsApi.getOccupiedSeats(flightScheduleId);
            const normalized = Array.from(
                new Set(
                    raw
                        .map((s) => String(s).trim().toUpperCase())
                        .filter((s) => Boolean(s) && s !== ownSeat)
                )
            );
            setOccupiedSeats(normalized);
        } catch (err) {
            setOccupiedSeats([]);
            setError(formatApiError(err, 'Could not load cabin seat map.'));
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        if (!opened || !ticket) return;
        setSelectedSeat(currentSeat);
        void loadSeats(ticket.flightScheduleId, currentSeat);
    }, [opened, ticket, currentSeat, loadSeats]);

    const computedRows = useMemo(() => {
        const baseRows = resolveFlightRows(flight);
        const maxSeatRow = Math.max(
            extractRowNumber(currentSeat),
            extractRowNumber(selectedSeat),
            ...occupiedSeats.map((s) => extractRowNumber(s))
        );
        return Math.max(baseRows, maxSeatRow, 12);
    }, [flight, currentSeat, selectedSeat, occupiedSeats]);

    const displayedOccupiedSeats = useMemo(() => {
        if (mode === 'view' && currentSeat) {
            return Array.from(new Set([...occupiedSeats, currentSeat]));
        }
        return occupiedSeats;
    }, [mode, currentSeat, occupiedSeats]);

    const handleSave = async () => {
        if (!ticket || !onConfirmSeatChange) return;
        const clean = selectedSeat.trim().toUpperCase();
        if (!clean) {
            setError('Please select a seat.');
            return;
        }
        if (clean === currentSeat) {
            onClose();
            return;
        }

        const ok = await onConfirmSeatChange(ticket.id, clean);
        if (ok) {
            onClose();
        }
    };

    const titleText = flight
        ? `${mode === 'change' ? 'Change Seat' : 'Your Seat'} · ${flight.flightNumber} (${flight.departureAirport} → ${flight.arrivalAirport})`
        : `${mode === 'change' ? 'Change Seat' : 'Your Seat'} · Flight #${ticket?.flightScheduleId ?? ''}`;

    return (
        <Modal opened={opened} onClose={onClose} title={titleText} size="lg" radius="lg" centered>
            {ticket && (
                <Stack gap="md">
                    <Group justify="space-between" wrap="wrap">
                        <Group gap="xs">
                            <Badge variant="light" color="blue">
                                Current Seat: {currentSeat || '—'}
                            </Badge>
                            {mode === 'change' && (
                                <Badge variant="light" color="cyan">
                                    New Seat: {selectedSeat || '—'}
                                </Badge>
                            )}
                        </Group>

                        {flight && (
                            <Text size="sm" c="dimmed">
                                Departure:{' '}
                                <Text span fw={600}>
                                    {new Date(flight.departureTime).toLocaleString('en-GB')}
                                </Text>
                            </Text>
                        )}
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
                            rows={computedRows}
                            occupiedSeats={displayedOccupiedSeats}
                            selectedSeat={mode === 'change' ? selectedSeat : currentSeat}
                            onSelectSeat={mode === 'change' ? (code) => setSelectedSeat(code) : undefined}
                            readOnly={mode === 'view'}
                            disabled={submitting}
                        />
                    )}

                    <Group justify="flex-end" mt="xs">
                        <Button variant="subtle" color="gray" radius="md" onClick={onClose}>
                            {mode === 'view' ? 'Close' : 'Cancel'}
                        </Button>

                        {mode === 'change' && onConfirmSeatChange && (
                            <Button
                                radius="md"
                                loading={submitting}
                                disabled={!selectedSeat || selectedSeat === currentSeat}
                                leftSection={<IconCheck size={16} />}
                                onClick={() => void handleSave()}
                            >
                                Save Seat ({selectedSeat || currentSeat})
                            </Button>
                        )}
                    </Group>
                </Stack>
            )}
        </Modal>
    );
}