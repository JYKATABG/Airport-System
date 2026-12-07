import { useCallback, useEffect, useMemo, useState } from 'react';
import {
    ActionIcon,
    Alert,
    Badge,
    Button,
    Card,
    Divider,
    Group,
    Loader,
    Paper,
    SimpleGrid,
    Stack,
    Tabs,
    Text,
    useComputedColorScheme,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import {
    IconAlertCircle,
    IconArmchair,
    IconCheck,
    IconClock,
    IconPlaneDeparture,
    IconRefresh,
    IconTicket,
    IconTrash,
} from '@tabler/icons-react';
import { ConfirmModal } from '../../../ui/ConfirmModal';
import { formatApiError } from '../../../utils/apiError';
import { flightSchedulesApi } from '../../flightSchedule/api/flightSchedulesApi';
import type { FlightSchedule } from '../../flightSchedule/types/flightSchedule.types';
import { ticketsApi } from '../api/ticketsApi';
import { TicketSeatModal } from '../components/TicketSeatModal';
import type { Ticket, TicketStatusApiValue } from '../types/ticket.types';

type NormalizedStatus = 'Booked' | 'CheckedIn' | 'Cancelled' | 'Unknown';

function normalizeStatus(status: TicketStatusApiValue): NormalizedStatus {
    const s = String(status).trim();
    if (s === 'Booked' || s === '0') return 'Booked';
    if (s === 'Cancelled' || s === '1') return 'Cancelled';
    if (s === 'CheckedIn' || s === '2') return 'CheckedIn';
    return 'Unknown';
}

function formatDuration(minutes?: number): string | null {
    if (!minutes || minutes <= 0) return null;
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

function formatCountdown(departureIso: string, nowMs: number): string {
    const diffMs = new Date(departureIso).getTime() - nowMs;
    if (diffMs <= 0) return 'Departed';

    const totalMinutes = Math.floor(diffMs / 60000);
    const days = Math.floor(totalMinutes / (60 * 24));
    const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
    const minutes = totalMinutes % 60;

    if (days > 0) return `Departs in ${days}d ${hours}h`;
    if (hours > 0) return `Departs in ${hours}h ${minutes}m`;
    return `Departs in ${minutes}m`;
}

function getCheckInHint(departureIso: string, nowMs: number): string {
    const depMs = new Date(departureIso).getTime();
    if (depMs <= nowMs) return 'Flight has already departed.';

    const checkInOpensMs = depMs - 3 * 60 * 60 * 1000;
    const checkInClosesMs = depMs - 45 * 60 * 1000;

    if (nowMs < checkInOpensMs) {
        return `Check-in opens ${new Date(checkInOpensMs).toLocaleString('en-GB')} (3h before takeoff).`;
    }
    if (nowMs <= checkInClosesMs) {
        return 'Check-in window is open now.';
    }
    return 'Online check-in closed (45m before takeoff); proceed to gate/desk.';
}

export function MyTicketsSection() {
    const computedColorScheme = useComputedColorScheme('light', {
        getInitialValueInEffect: true,
    });
    const isDark = computedColorScheme === 'dark';

    const [tickets, setTickets] = useState<Ticket[]>([]);
    const [flightsById, setFlightsById] = useState<Record<number, FlightSchedule>>({});
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [activeTab, setActiveTab] = useState<string | null>('upcoming');
    const [nowMs, setNowMs] = useState(() => Date.now());

    const [actionTicketId, setActionTicketId] = useState<number | null>(null);
    const [seatModalState, setSeatModalState] = useState<{
        mode: 'view' | 'change';
        ticket: Ticket;
    } | null>(null);
    const [cancellingTicket, setCancellingTicket] = useState<Ticket | null>(null);

    const loadData = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const [myTickets, allFlights] = await Promise.all([
                ticketsApi.getMine(),
                flightSchedulesApi.getAll().catch(() => [] as FlightSchedule[]),
            ]);

            setTickets(Array.isArray(myTickets) ? myTickets : []);

            const map: Record<number, FlightSchedule> = {};
            if (Array.isArray(allFlights)) {
                for (const f of allFlights) {
                    map[f.id] = f;
                }
            }
            setFlightsById(map);
            setNowMs(Date.now());
        } catch (err) {
            setError(formatApiError(err, 'Could not load your tickets.'));
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void loadData();
    }, [loadData]);

    useEffect(() => {
        const timer = window.setInterval(() => {
            setNowMs(Date.now());
        }, 60_000);
        return () => window.clearInterval(timer);
    }, []);

    const categorized = useMemo(() => {
        const upcoming: Ticket[] = [];
        const past: Ticket[] = [];
        const cancelled: Ticket[] = [];

        for (const t of tickets) {
            const st = normalizeStatus(t.status);
            if (st === 'Cancelled') {
                cancelled.push(t);
                continue;
            }

            const flight = flightsById[t.flightScheduleId];
            const isDeparted = flight ? new Date(flight.departureTime).getTime() <= nowMs : false;

            if (isDeparted) {
                past.push(t);
            } else {
                upcoming.push(t);
            }
        }

        return { upcoming, past, cancelled };
    }, [tickets, flightsById, nowMs]);

    const checkedInCount = useMemo(
        () => tickets.filter((t) => normalizeStatus(t.status) === 'CheckedIn').length,
        [tickets]
    );

    const handleCheckIn = async (ticket: Ticket) => {
        setActionTicketId(ticket.id);
        try {
            await ticketsApi.update(ticket.id, { status: 'CheckedIn' });
            notifications.show({
                title: 'Checked In',
                message: `You are checked in for seat ${ticket.seatNumber}.`,
                color: 'teal',
            });
            await loadData();
        } catch (err) {
            notifications.show({
                title: 'Check-In Failed',
                message: formatApiError(err, 'Could not complete check-in.'),
                color: 'red',
            });
        } finally {
            setActionTicketId(null);
        }
    };

    const handleSeatChange = async (ticketId: number, newSeatNumber: string): Promise<boolean> => {
        setActionTicketId(ticketId);
        try {
            await ticketsApi.update(ticketId, { seatNumber: newSeatNumber });
            notifications.show({
                title: 'Seat Updated',
                message: `Your seat has been changed to ${newSeatNumber}.`,
                color: 'green',
            });
            await loadData();
            return true;
        } catch (err) {
            notifications.show({
                title: 'Seat Change Failed',
                message: formatApiError(err, 'Could not update your seat.'),
                color: 'red',
            });
            return false;
        } finally {
            setActionTicketId(null);
        }
    };

    const handleConfirmCancel = async () => {
        if (!cancellingTicket) return;
        setActionTicketId(cancellingTicket.id);
        try {
            await ticketsApi.cancel(cancellingTicket.id);
            notifications.show({
                title: 'Ticket Cancelled',
                message: `Ticket #${cancellingTicket.id} has been cancelled.`,
                color: 'orange',
            });
            setCancellingTicket(null);
            await loadData();
        } catch (err) {
            notifications.show({
                title: 'Cancellation Failed',
                message: formatApiError(err, 'Could not cancel this ticket.'),
                color: 'red',
            });
        } finally {
            setActionTicketId(null);
        }
    };

    const renderTicketCard = (ticket: Ticket) => {
        const status = normalizeStatus(ticket.status);
        const flight = flightsById[ticket.flightScheduleId];
        const depDate = flight ? new Date(flight.departureTime) : null;
        const isDeparted = depDate ? depDate.getTime() <= nowMs : false;
        const isBusy = actionTicketId === ticket.id;
        const durationText = formatDuration(flight?.estimatedDurationMinutes);
        const fareValue = ticket.price ?? flight?.ticketPrice ?? 0;

        const statusBadgeColor =
            status === 'CheckedIn'
                ? 'teal'
                : status === 'Booked'
                    ? 'blue'
                    : status === 'Cancelled'
                        ? 'red'
                        : 'gray';

        return (
            <Card
                key={ticket.id}
                withBorder
                radius={16}
                padding="lg"
                style={{
                    backgroundColor: isDark ? 'var(--mantine-color-dark-7)' : 'var(--mantine-color-white)',
                }}
            >
                <Stack justify="space-between" h="100%" gap="md">
                    <Stack gap="xs">
                        <Group justify="space-between" align="center">
                            <Group gap="xs">
                                <Badge variant="filled" color="blue" radius="sm">
                                    {flight?.flightNumber ?? `Flight #${ticket.flightScheduleId}`}
                                </Badge>
                                <Badge variant="light" color={statusBadgeColor} radius="sm">
                                    {status}
                                </Badge>
                                {isDeparted && status !== 'Cancelled' && (
                                    <Badge variant="outline" color="gray" radius="sm">
                                        Departed
                                    </Badge>
                                )}
                            </Group>

                            <Text size="xs" c="dimmed">
                                Ticket #{ticket.id}
                            </Text>
                        </Group>

                        {flight ? (
                            <Group justify="space-between" align="center" my="xs">
                                <div>
                                    <Text fw={800} size="xl">
                                        {flight.departureAirport}
                                    </Text>
                                    <Text size="xs" c="dimmed">
                                        Origin
                                    </Text>
                                </div>

                                <Stack gap={2} align="center">
                                    <IconPlaneDeparture size={18} />
                                    {durationText && (
                                        <Text size="11px" c="dimmed">
                                            {durationText}
                                        </Text>
                                    )}
                                </Stack>

                                <div style={{ textAlign: 'right' }}>
                                    <Text fw={800} size="xl">
                                        {flight.arrivalAirport}
                                    </Text>
                                    <Text size="xs" c="dimmed">
                                        Destination
                                    </Text>
                                </div>
                            </Group>
                        ) : (
                            <Text fw={700} size="md" my="xs">
                                Flight Schedule #{ticket.flightScheduleId}
                            </Text>
                        )}

                        <Group justify="space-between" wrap="wrap" gap="xs">
                            <Group gap={6}>
                                <IconClock size={15} />
                                <Text size="sm" fw={500}>
                                    {depDate ? depDate.toLocaleString('en-GB') : 'Schedule details unavailable'}
                                </Text>
                            </Group>

                            {depDate && status !== 'Cancelled' && (
                                <Badge variant="light" color={isDeparted ? 'gray' : 'cyan'} size="sm">
                                    {formatCountdown(flight!.departureTime, nowMs)}
                                </Badge>
                            )}
                        </Group>

                        {flight?.aircraftRegistrationNumber && (
                            <Text size="xs" c="dimmed">
                                Aircraft:{' '}
                                <Text span fw={500}>
                                    {flight.aircraftRegistrationNumber}
                                    {flight.aircraftModelName ? ` (${flight.aircraftModelName})` : ''}
                                </Text>
                            </Text>
                        )}

                        {depDate && status !== 'Cancelled' && (
                            <Text size="xs" c="dimmed">
                                {getCheckInHint(flight!.departureTime, nowMs)}
                            </Text>
                        )}
                    </Stack>

                    <div>
                        <Divider my="sm" />
                        <Group justify="space-between" align="center" mb="sm">
                            <div>
                                <Text size="11px" tt="uppercase" fw={600} c="dimmed">
                                    Seat
                                </Text>
                                <Text fw={800} size="lg">
                                    {ticket.seatNumber}
                                </Text>
                            </div>

                            <div style={{ textAlign: 'right' }}>
                                <Text size="11px" tt="uppercase" fw={600} c="dimmed">
                                    Fare Paid
                                </Text>
                                <Text fw={700} size="lg">
                                    {Number(fareValue).toFixed(2)} €
                                </Text>
                            </div>
                        </Group>

                        <Group gap="xs" wrap="wrap">
                            <Button
                                variant="light"
                                size="xs"
                                radius="md"
                                leftSection={<IconArmchair size={15} />}
                                onClick={() => setSeatModalState({ mode: 'view', ticket })}
                            >
                                Seat Map
                            </Button>

                            {status === 'Booked' && !isDeparted && (
                                <>
                                    <Button
                                        variant="filled"
                                        color="teal"
                                        size="xs"
                                        radius="md"
                                        loading={isBusy}
                                        leftSection={<IconCheck size={15} />}
                                        onClick={() => void handleCheckIn(ticket)}
                                    >
                                        Check In
                                    </Button>

                                    <Button
                                        variant="default"
                                        size="xs"
                                        radius="md"
                                        disabled={isBusy}
                                        onClick={() => setSeatModalState({ mode: 'change', ticket })}
                                    >
                                        Change Seat
                                    </Button>
                                </>
                            )}

                            {status !== 'Cancelled' && !isDeparted && (
                                <Button
                                    variant="subtle"
                                    color="red"
                                    size="xs"
                                    radius="md"
                                    disabled={isBusy}
                                    leftSection={<IconTrash size={14} />}
                                    onClick={() => setCancellingTicket(ticket)}
                                >
                                    Cancel
                                </Button>
                            )}
                        </Group>
                    </div>
                </Stack>
            </Card>
        );
    };

    const currentList =
        activeTab === 'past'
            ? categorized.past
            : activeTab === 'cancelled'
                ? categorized.cancelled
                : categorized.upcoming;

    return (
        <Stack gap="lg">
            <Group justify="space-between" align="center" wrap="wrap">
                <Text size="sm" c="dimmed">
                    Track your reservations, departure times, check-in status, and cabin seats.
                </Text>

                <ActionIcon
                    variant="default"
                    size="lg"
                    radius="md"
                    aria-label="Refresh tickets"
                    onClick={() => void loadData()}
                >
                    <IconRefresh size={18} />
                </ActionIcon>
            </Group>

            <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="md">
                <Paper withBorder p="md" radius="md">
                    <Text size="xs" c="dimmed" tt="uppercase" fw={600}>
                        Upcoming Flights
                    </Text>
                    <Text fw={800} size="xl" mt={4}>
                        {categorized.upcoming.length}
                    </Text>
                </Paper>

                <Paper withBorder p="md" radius="md">
                    <Text size="xs" c="dimmed" tt="uppercase" fw={600}>
                        Checked In
                    </Text>
                    <Text fw={800} size="xl" mt={4}>
                        {checkedInCount}
                    </Text>
                </Paper>

                <Paper withBorder p="md" radius="md">
                    <Text size="xs" c="dimmed" tt="uppercase" fw={600}>
                        Total Tickets
                    </Text>
                    <Text fw={800} size="xl" mt={4}>
                        {tickets.length}
                    </Text>
                </Paper>
            </SimpleGrid>

            {error && (
                <Alert icon={<IconAlertCircle size={16} />} color="red" radius="md">
                    {error}
                </Alert>
            )}

            <Tabs value={activeTab} onChange={setActiveTab} radius="md">
                <Tabs.List mb="md">
                    <Tabs.Tab value="upcoming" leftSection={<IconTicket size={15} />}>
                        Upcoming ({categorized.upcoming.length})
                    </Tabs.Tab>
                    <Tabs.Tab value="past">Past / Departed ({categorized.past.length})</Tabs.Tab>
                    <Tabs.Tab value="cancelled">Cancelled ({categorized.cancelled.length})</Tabs.Tab>
                </Tabs.List>

                {loading ? (
                    <Paper withBorder p="xl" radius="lg">
                        <Group justify="center">
                            <Loader size="sm" />
                            <Text size="sm" c="dimmed">
                                Loading your tickets...
                            </Text>
                        </Group>
                    </Paper>
                ) : currentList.length === 0 ? (
                    <Paper withBorder p="xl" radius="lg">
                        <Text ta="center" c="dimmed">
                            No tickets in this category.
                        </Text>
                    </Paper>
                ) : (
                    <SimpleGrid cols={{ base: 1, md: 2, lg: 3 }} spacing="lg">
                        {currentList.map(renderTicketCard)}
                    </SimpleGrid>
                )}
            </Tabs>

            <TicketSeatModal
                opened={Boolean(seatModalState)}
                mode={seatModalState?.mode ?? 'view'}
                ticket={seatModalState?.ticket ?? null}
                flight={
                    seatModalState ? flightsById[seatModalState.ticket.flightScheduleId] : undefined
                }
                submitting={Boolean(seatModalState && actionTicketId === seatModalState.ticket.id)}
                onClose={() => setSeatModalState(null)}
                onConfirmSeatChange={handleSeatChange}
            />

            <ConfirmModal
                opened={Boolean(cancellingTicket)}
                title="Cancel Ticket"
                message={`Are you sure you want to cancel ticket #${cancellingTicket?.id ?? ''} (Seat ${cancellingTicket?.seatNumber ?? ''})?`}
                loading={Boolean(cancellingTicket && actionTicketId === cancellingTicket.id)}
                onClose={() => setCancellingTicket(null)}
                onConfirm={handleConfirmCancel}
            />
        </Stack>
    );
}