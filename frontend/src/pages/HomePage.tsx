import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    ActionIcon,
    Alert,
    Badge,
    Box,
    Button,
    Card,
    Container,
    Divider,
    Grid,
    Group,
    Loader,
    Pagination,
    Paper,
    SimpleGrid,
    Stack,
    Text,
    TextInput,
    Title,
    useComputedColorScheme,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import {
    IconAlertCircle,
    IconArrowRight,
    IconClock,
    IconLuggage,
    IconMail,
    IconPlaneDeparture,
    IconRefresh,
    IconSearch,
    IconShieldCheck,
    IconSparkles,
    IconTicket,
} from '@tabler/icons-react';
import { PassengerBookTicketModal } from '../components/PassengerBookTicketModal';
import { useAuth } from '../auth/AuthContext';
import type { FlightSchedule } from '../features/flightSchedule/types/flightSchedule.types';
import { flightSchedulesApi } from '../features/flightSchedule/api/flightSchedulesApi';
import { formatApiError } from '../utils/apiError';
import type { TicketCreateDto } from '../features/tickets/types/ticket.types';
import { ticketsApi } from '../features/tickets/api/ticketsApi';

const PAGE_SIZE = 6;

export function HomePage() {
    const navigate = useNavigate();
    const { isAuthenticated } = useAuth();
    const computedColorScheme = useComputedColorScheme('light', {
        getInitialValueInEffect: true,
    });
    const isDark = computedColorScheme === 'dark';

    const [flights, setFlights] = useState<FlightSchedule[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const [fromQuery, setFromQuery] = useState('');
    const [toQuery, setToQuery] = useState('');
    const [dateQuery, setDateQuery] = useState('');

    const [page, setPage] = useState(1);

    const [selectedFlight, setSelectedFlight] = useState<FlightSchedule | null>(null);
    const [bookingLoading, setBookingLoading] = useState(false);
    const [newsletterEmail, setNewsletterEmail] = useState('');

    const loadFlights = async () => {
        setLoading(true);
        setError(null);
        try {
            const data = await flightSchedulesApi.getAll();
            setFlights(Array.isArray(data) ? data : []);
        } catch (err) {
            setError(formatApiError(err, 'Unable to load available flights right now.'));
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        void loadFlights();
    }, []);

    const upcomingFlights = useMemo(() => {
        const now = Date.now();
        return flights
            .filter((f) => new Date(f.departureTime).getTime() > now)
            .sort(
                (a, b) =>
                    new Date(a.departureTime).getTime() - new Date(b.departureTime).getTime()
            );
    }, [flights]);

    const filteredFlights = useMemo(() => {
        const from = fromQuery.trim().toLowerCase();
        const to = toQuery.trim().toLowerCase();

        return upcomingFlights.filter((flight) => {
            if (from && !flight.departureAirport.toLowerCase().includes(from)) {
                return false;
            }
            if (to && !flight.arrivalAirport.toLowerCase().includes(to)) {
                return false;
            }
            if (dateQuery) {
                const flightDate = new Date(flight.departureTime).toISOString().slice(0, 10);
                if (flightDate !== dateQuery) {
                    return false;
                }
            }
            return true;
        });
    }, [upcomingFlights, fromQuery, toQuery, dateQuery]);

    const totalItems = filteredFlights.length;
    const totalPages = Math.max(1, Math.ceil(totalItems / PAGE_SIZE));

    useEffect(() => {
        setPage(1);
    }, [fromQuery, toQuery, dateQuery]);

    useEffect(() => {
        if (page > totalPages) {
            setPage(totalPages);
        }
    }, [page, totalPages]);

    const paginatedFlights = useMemo(() => {
        const start = (page - 1) * PAGE_SIZE;
        return filteredFlights.slice(start, start + PAGE_SIZE);
    }, [filteredFlights, page]);

    const handlePageChange = (nextPage: number) => {
        setPage(nextPage);
        document
            .getElementById('available-flights-section')
            ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };

    const handleBookClick = (flight: FlightSchedule) => {
        if (!isAuthenticated) {
            notifications.show({
                title: 'Sign In Required',
                message: 'Please sign in to your account to book a flight ticket.',
                color: 'blue',
            });
            navigate('/login', { state: { from: '/' } });
            return;
        }
        setSelectedFlight(flight);
    };

    const handleConfirmBook = async (dto: TicketCreateDto): Promise<boolean> => {
        setBookingLoading(true);
        try {
            await ticketsApi.create(dto);
            notifications.show({
                title: 'Ticket Booked',
                message: `Seat ${dto.seatNumber} is confirmed for your flight.`,
                color: 'green',
            });
            return true;
        } catch (err) {
            notifications.show({
                title: 'Booking Failed',
                message: formatApiError(err, 'Could not complete your ticket booking.'),
                color: 'red',
            });
            return false;
        } finally {
            setBookingLoading(false);
        }
    };

    const handleNewsletterSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!newsletterEmail.trim()) return;
        notifications.show({
            title: 'Alerts Enabled',
            message: `Flight alerts will be sent to ${newsletterEmail.trim()}.`,
            color: 'teal',
        });
        setNewsletterEmail('');
    };

    const rangeStart = totalItems === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
    const rangeEnd = Math.min(page * PAGE_SIZE, totalItems);

    return (
        <Container size="xl" px={0}>
            {/* Hero Banner */}
            <Paper
                className="skyport-enter"
                radius={20}
                p={{ base: 'xl', md: 44 }}
                mb="xl"
                style={{
                    position: 'relative',
                    overflow: 'hidden',
                    background: isDark
                        ? 'radial-gradient(circle at 85% 20%, rgba(34, 184, 207, 0.24), transparent 45%), linear-gradient(125deg, #0b132b 0%, #14213d 55%, #1d3557 100%)'
                        : 'radial-gradient(circle at 85% 20%, rgba(56, 189, 248, 0.35), transparent 45%), linear-gradient(125deg, #0f172a 0%, #1e3a8a 58%, #0284c7 100%)',
                    color: 'white',
                    border: isDark
                        ? '1px solid var(--mantine-color-dark-4)'
                        : '1px solid rgba(255,255,255,0.14)',
                }}
            >
                <Box
                    className="skyport-float"
                    visibleFrom="md"
                    style={{
                        position: 'absolute',
                        right: 48,
                        top: 38,
                        opacity: 0.16,
                        pointerEvents: 'none',
                    }}
                >
                    <IconPlaneDeparture size={132} stroke={1.3} />
                </Box>

                <Stack gap="md" style={{ position: 'relative', zIndex: 1 }}>
                    <Group gap="xs">
                        <Badge
                            variant="filled"
                            color="cyan"
                            size="md"
                            radius="sm"
                            leftSection={<IconSparkles size={13} />}
                        >
                            Direct & Connecting Routes
                        </Badge>
                        <Badge
                            variant="outline"
                            color="gray"
                            size="md"
                            radius="sm"
                            style={{ color: '#e2e8f0', borderColor: 'rgba(226,232,240,0.35)' }}
                        >
                            {upcomingFlights.length} Upcoming Flights
                        </Badge>
                    </Group>

                    <Title
                        order={1}
                        fw={800}
                        maw={680}
                        style={{
                            fontSize: 'clamp(2rem, 4vw, 3.1rem)',
                            lineHeight: 1.08,
                            letterSpacing: '-0.03em',
                        }}
                    >
                        Seamless departures from runway to gate.
                    </Title>

                    <Text size="md" maw={560} c="gray.2" lh={1.6}>
                        Explore live flight schedules, pick your exact seat in seconds, and travel
                        with transparent fares.
                    </Text>

                    <Paper
                        p="md"
                        radius={16}
                        mt="sm"
                        shadow="xl"
                        style={{
                            backgroundColor: isDark
                                ? 'rgba(26, 27, 30, 0.94)'
                                : 'rgba(255, 255, 255, 0.98)',
                            color: isDark ? 'white' : 'var(--mantine-color-dark-9)',
                            border: `1px solid ${isDark ? 'var(--mantine-color-dark-4)' : 'var(--mantine-color-gray-2)'
                                }`,
                        }}
                    >
                        <Grid gap="md" align="flex-end">
                            <Grid.Col span={{ base: 12, sm: 6, md: 3 }}>
                                <TextInput
                                    label="From"
                                    placeholder="Origin (e.g. SOF)"
                                    radius="md"
                                    value={fromQuery}
                                    onChange={(e) => setFromQuery(e.currentTarget.value)}
                                />
                            </Grid.Col>
                            <Grid.Col span={{ base: 12, sm: 6, md: 3 }}>
                                <TextInput
                                    label="To"
                                    placeholder="Destination (e.g. LHR)"
                                    radius="md"
                                    value={toQuery}
                                    onChange={(e) => setToQuery(e.currentTarget.value)}
                                />
                            </Grid.Col>
                            <Grid.Col span={{ base: 12, sm: 6, md: 3 }}>
                                <TextInput
                                    type="date"
                                    label="Departure Date"
                                    radius="md"
                                    value={dateQuery}
                                    onChange={(e) => setDateQuery(e.currentTarget.value)}
                                />
                            </Grid.Col>
                            <Grid.Col span={{ base: 12, sm: 6, md: 3 }}>
                                <Group gap="xs" grow>
                                    <Button
                                        radius="md"
                                        size="md"
                                        leftSection={<IconSearch size={17} />}
                                        onClick={() => {
                                            document
                                                .getElementById('available-flights-section')
                                                ?.scrollIntoView({ behavior: 'smooth' });
                                        }}
                                    >
                                        Find Flights
                                    </Button>
                                    {(fromQuery || toQuery || dateQuery) && (
                                        <Button
                                            variant="subtle"
                                            color="gray"
                                            size="md"
                                            radius="md"
                                            onClick={() => {
                                                setFromQuery('');
                                                setToQuery('');
                                                setDateQuery('');
                                            }}
                                        >
                                            Clear
                                        </Button>
                                    )}
                                </Group>
                            </Grid.Col>
                        </Grid>
                    </Paper>
                </Stack>
            </Paper>

            {/* Available Flights */}
            <Box id="available-flights-section" mb={44} className="skyport-enter">
                <Group justify="space-between" align="flex-end" mb="lg">
                    <div>
                        <Text
                            size="xs"
                            fw={700}
                            tt="uppercase"
                            c="blue"
                            style={{ letterSpacing: '0.06em' }}
                        >
                            Live Schedule
                        </Text>
                        <Title order={2} fw={800} style={{ letterSpacing: '-0.02em' }}>
                            Available Flights
                        </Title>
                    </div>
                    <Group gap="xs">
                        {totalItems > 0 && (
                            <Text size="xs" c="dimmed" fw={500}>
                                Showing {rangeStart}–{rangeEnd} of {totalItems}
                            </Text>
                        )}
                        <ActionIcon
                            variant="default"
                            size="lg"
                            radius="md"
                            aria-label="Refresh flights"
                            onClick={() => void loadFlights()}
                        >
                            <IconRefresh size={18} />
                        </ActionIcon>
                    </Group>
                </Group>

                {error && (
                    <Alert
                        icon={<IconAlertCircle size={16} />}
                        title="Schedule Error"
                        color="red"
                        mb="md"
                        radius="md"
                    >
                        {error}
                    </Alert>
                )}

                {loading ? (
                    <Paper withBorder p="xl" radius="lg">
                        <Group justify="center">
                            <Loader size="sm" />
                            <Text size="sm" c="dimmed">
                                Loading available flights...
                            </Text>
                        </Group>
                    </Paper>
                ) : paginatedFlights.length === 0 ? (
                    <Paper withBorder p="xl" radius="lg">
                        <Text ta="center" c="dimmed">
                            No scheduled flights match your search criteria.
                        </Text>
                    </Paper>
                ) : (
                    <>
                        <SimpleGrid cols={{ base: 1, md: 2, lg: 3 }} spacing="lg">
                            {paginatedFlights.map((flight, index) => {
                                const globalIndex = (page - 1) * PAGE_SIZE + index;
                                const gateLabel = `T${(globalIndex % 2) + 1} · G${10 + ((globalIndex * 3) % 18)}`;
                                const depDate = new Date(flight.departureTime);
                                const delayMs = Math.min(index * 65, 420);

                                return (
                                    <Card
                                        key={flight.id}
                                        withBorder
                                        radius={16}
                                        padding="lg"
                                        className="skyport-enter-stagger skyport-flight-card"
                                        style={{
                                            animationDelay: `${delayMs}ms`,
                                            backgroundColor: isDark
                                                ? 'var(--mantine-color-dark-7)'
                                                : 'var(--mantine-color-white)',
                                        }}
                                    >
                                        <Stack justify="space-between" h="100%" gap="md">
                                            <Box>
                                                <Group justify="space-between" align="center" mb="sm">
                                                    <Badge variant="light" color="blue" size="md" radius="sm">
                                                        {flight.flightNumber}
                                                    </Badge>
                                                    <Group gap={6}>
                                                        <span className="skyport-live-dot" />
                                                        <Text size="xs" fw={600} c="teal">
                                                            On Time · {gateLabel}
                                                        </Text>
                                                    </Group>
                                                </Group>

                                                <Group justify="space-between" align="center" my="sm">
                                                    <Box>
                                                        <Text fw={800} size="xl" style={{ letterSpacing: '-0.02em' }}>
                                                            {flight.departureAirport}
                                                        </Text>
                                                        <Text size="xs" c="dimmed">
                                                            Origin
                                                        </Text>
                                                    </Box>

                                                    <Group gap={6} c="dimmed">
                                                        <Box w={24} h={1} bg="currentColor" style={{ opacity: 0.35 }} />
                                                        <IconPlaneDeparture size={18} />
                                                        <IconArrowRight size={14} />
                                                    </Group>

                                                    <Box ta="right">
                                                        <Text fw={800} size="xl" style={{ letterSpacing: '-0.02em' }}>
                                                            {flight.arrivalAirport}
                                                        </Text>
                                                        <Text size="xs" c="dimmed">
                                                            Destination
                                                        </Text>
                                                    </Box>
                                                </Group>

                                                <Text size="xs" c="dimmed" mt="xs">
                                                    Departure:{' '}
                                                    <Text span fw={600} c={isDark ? 'gray.2' : 'dark.7'}>
                                                        {depDate.toLocaleDateString('en-GB', {
                                                            weekday: 'short',
                                                            day: '2-digit',
                                                            month: 'short',
                                                            year: 'numeric',
                                                        })}{' '}
                                                        at{' '}
                                                        {depDate.toLocaleTimeString('en-GB', {
                                                            hour: '2-digit',
                                                            minute: '2-digit',
                                                        })}
                                                    </Text>
                                                </Text>
                                            </Box>

                                            <Box>
                                                <Divider my="sm" />
                                                <Group justify="space-between" align="center">
                                                    <Box>
                                                        <Text size="11px" tt="uppercase" fw={600} c="dimmed">
                                                            Ticket Fare
                                                        </Text>
                                                        <Text fw={800} size="xl" style={{ letterSpacing: '-0.02em' }}>
                                                            {Number(flight.ticketPrice).toFixed(2)} €
                                                        </Text>
                                                    </Box>

                                                    <Button
                                                        radius="md"
                                                        leftSection={<IconTicket size={16} />}
                                                        onClick={() => handleBookClick(flight)}
                                                    >
                                                        Book Seat
                                                    </Button>
                                                </Group>
                                            </Box>
                                        </Stack>
                                    </Card>
                                );
                            })}
                        </SimpleGrid>

                        {totalItems > PAGE_SIZE && (
                            <Group justify="space-between" align="center" mt="xl" wrap="wrap">
                                <Text size="sm" c="dimmed">
                                    Showing {rangeStart}–{rangeEnd} of {totalItems} flights
                                </Text>

                                <Pagination
                                    value={page}
                                    onChange={handlePageChange}
                                    total={totalPages}
                                    radius="md"
                                    withEdges
                                />
                            </Group>
                        )}
                    </>
                )}
            </Box>

            {/* Passenger Services */}
            <Box mb={40} className="skyport-enter">
                <Title order={3} fw={700} mb="md" style={{ letterSpacing: '-0.02em' }}>
                    Travel Essentials
                </Title>
                <SimpleGrid cols={{ base: 1, md: 3 }} spacing="lg">
                    <Card withBorder radius={16} padding="lg" className="skyport-flight-card">
                        <Stack gap="xs">
                            <Box
                                w={38}
                                h={38}
                                style={{
                                    borderRadius: 10,
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    backgroundColor: isDark
                                        ? 'rgba(34, 139, 230, 0.16)'
                                        : 'var(--mantine-color-blue-0)',
                                    color: 'var(--mantine-color-blue-6)',
                                }}
                            >
                                <IconClock size={20} />
                            </Box>
                            <Text fw={700}>Check-In & Boarding</Text>
                            <Text size="sm" c="dimmed" lh={1.55}>
                                Counters open 3 hours prior to departure and close 45 minutes before
                                takeoff.
                            </Text>
                        </Stack>
                    </Card>

                    <Card withBorder radius={16} padding="lg" className="skyport-flight-card">
                        <Stack gap="xs">
                            <Box
                                w={38}
                                h={38}
                                style={{
                                    borderRadius: 10,
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    backgroundColor: isDark
                                        ? 'rgba(34, 139, 230, 0.16)'
                                        : 'var(--mantine-color-blue-0)',
                                    color: 'var(--mantine-color-blue-6)',
                                }}
                            >
                                <IconLuggage size={20} />
                            </Box>
                            <Text fw={700}>Baggage Guidelines</Text>
                            <Text size="sm" c="dimmed" lh={1.55}>
                                Carry-on up to 8 kg included; clearly tag bags with your contact details.
                            </Text>
                        </Stack>
                    </Card>

                    <Card withBorder radius={16} padding="lg" className="skyport-flight-card">
                        <Stack gap="xs">
                            <Box
                                w={38}
                                h={38}
                                style={{
                                    borderRadius: 10,
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    backgroundColor: isDark
                                        ? 'rgba(34, 139, 230, 0.16)'
                                        : 'var(--mantine-color-blue-0)',
                                    color: 'var(--mantine-color-blue-6)',
                                }}
                            >
                                <IconShieldCheck size={20} />
                            </Box>
                            <Text fw={700}>Security & ID Check</Text>
                            <Text size="sm" c="dimmed" lh={1.55}>
                                Keep valid ID or passport and boarding confirmation handy at security gates.
                            </Text>
                        </Stack>
                    </Card>
                </SimpleGrid>
            </Box>

            {/* Flight Alerts */}
            <Paper withBorder p="xl" radius={18} className="skyport-enter">
                <Group justify="space-between" align="center" wrap="wrap" gap="md">
                    <Box maw={480}>
                        <Text fw={700} size="lg">
                            Stay Updated on Route Fares & Gate Changes
                        </Text>
                        <Text size="sm" c="dimmed">
                            Get notified when new destinations or seasonal fares open.
                        </Text>
                    </Box>

                    <form onSubmit={handleNewsletterSubmit}>
                        <Group gap="xs">
                            <TextInput
                                type="email"
                                placeholder="you@example.com"
                                radius="md"
                                leftSection={<IconMail size={16} />}
                                value={newsletterEmail}
                                onChange={(e) => setNewsletterEmail(e.currentTarget.value)}
                                required
                                w={240}
                            />
                            <Button type="submit" radius="md">
                                Notify Me
                            </Button>
                        </Group>
                    </form>
                </Group>
            </Paper>

            <PassengerBookTicketModal
                opened={Boolean(selectedFlight)}
                flight={selectedFlight}
                loading={bookingLoading}
                onClose={() => setSelectedFlight(null)}
                onConfirmBook={handleConfirmBook}
            />
        </Container>
    );
}