// src/features/public/pages/FlightsCatalogPage.tsx
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
    Alert,
    Badge,
    Button,
    Card,
    Container,
    Grid,
    Group,
    Loader,
    Pagination,
    Select,
    SimpleGrid,
    Stack,
    Text,
    TextInput,
    Title,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import {
    IconAlertCircle,
    IconArrowRight,
    IconPlaneDeparture,
    IconSearch,
    IconTicket,
} from '@tabler/icons-react';
import { useAuth } from '../../../auth/AuthContext';
import { formatApiError } from '../../../utils/apiError';
import { ticketsApi } from '../../tickets/api/ticketsApi';
import type { TicketCreateDto } from '../../tickets/types/ticket.types';
import type { FlightSchedule } from '../../flightSchedule/types/flightSchedule.types';
import { flightSchedulesApi } from '../../flightSchedule/api/flightSchedulesApi';
import { PassengerBookTicketModal } from '../../../components/PassengerBookTicketModal';

const PAGE_SIZE = 6;

export function FlightsCatalogPage() {
    const { isAuthenticated } = useAuth();

    const [flights, setFlights] = useState<FlightSchedule[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    // Филтри и търсене
    const [searchQuery, setSearchQuery] = useState('');
    const [originFilter, setOriginFilter] = useState<string | null>(null);
    const [destinationFilter, setDestinationFilter] = useState<string | null>(null);

    // Пагинация
    const [page, setPage] = useState(1);
    const listTopRef = useRef<HTMLDivElement | null>(null);

    // Модал за избор на място и покупка на билет
    const [selectedFlight, setSelectedFlight] = useState<FlightSchedule | null>(null);
    const [modalOpened, setModalOpened] = useState(false);
    const [bookingLoading, setBookingLoading] = useState(false);

    const loadFlights = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const data = await flightSchedulesApi.getAll();
            setFlights(Array.isArray(data) ? data : []);
        } catch (err) {
            setError(formatApiError(err, 'Could not load available flights.'));
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void loadFlights();
    }, [loadFlights]);

    const originOptions = useMemo(() => {
        const unique = Array.from(
            new Set(flights.map((f) => f.departureAirport).filter(Boolean))
        ).sort();
        return unique.map((code) => ({ value: code, label: code }));
    }, [flights]);

    const destinationOptions = useMemo(() => {
        const unique = Array.from(
            new Set(flights.map((f) => f.arrivalAirport).filter(Boolean))
        ).sort();
        return unique.map((code) => ({ value: code, label: code }));
    }, [flights]);

    const filteredFlights = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();

        return flights.filter((flight) => {
            if (originFilter && flight.departureAirport !== originFilter) {
                return false;
            }
            if (destinationFilter && flight.arrivalAirport !== destinationFilter) {
                return false;
            }
            if (!q) return true;

            const matchesNumber = flight.flightNumber?.toLowerCase().includes(q);
            const matchesOrigin = flight.departureAirport?.toLowerCase().includes(q);
            const matchesDest = flight.arrivalAirport?.toLowerCase().includes(q);
            return Boolean(matchesNumber || matchesOrigin || matchesDest);
        });
    }, [flights, searchQuery, originFilter, destinationFilter]);

    const totalItems = filteredFlights.length;
    const totalPages = Math.max(1, Math.ceil(totalItems / PAGE_SIZE));

    // При смяна на филтрите/търсенето връщаме на страница 1
    useEffect(() => {
        setPage(1);
    }, [searchQuery, originFilter, destinationFilter]);

    // Ако общият брой страници намалее (напр. при филтриране), коригираме текущата страница
    useEffect(() => {
        if (page > totalPages) {
            setPage(totalPages);
        }
    }, [page, totalPages]);

    const paginatedFlights = useMemo(() => {
        const startIndex = (page - 1) * PAGE_SIZE;
        return filteredFlights.slice(startIndex, startIndex + PAGE_SIZE);
    }, [filteredFlights, page]);

    const handlePageChange = (nextPage: number) => {
        setPage(nextPage);
        listTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };

    const handleOpenBookingModal = (flight: FlightSchedule) => {
        if (!isAuthenticated) {
            notifications.show({
                title: 'Sign in required',
                message: 'Please log in to your account to select a seat and book a ticket.',
                color: 'yellow',
            });
            return;
        }

        setSelectedFlight(flight);
        setModalOpened(true);
    };

    const handleConfirmBook = async (dto: TicketCreateDto): Promise<boolean> => {
        setBookingLoading(true);
        try {
            await ticketsApi.create(dto);
            notifications.show({
                title: 'Ticket Booked',
                message: `Seat ${dto.seatNumber} has been reserved successfully.`,
                color: 'green',
            });
            await loadFlights();
            return true;
        } catch (err) {
            notifications.show({
                title: 'Booking Failed',
                message: formatApiError(err, 'Could not book ticket for the selected seat.'),
                color: 'red',
            });
            return false;
        } finally {
            setBookingLoading(false);
        }
    };

    const rangeStart = totalItems === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
    const rangeEnd = Math.min(page * PAGE_SIZE, totalItems);

    return (
        <Container size="xl" px={0}>
            <Stack gap="lg">
                <div ref={listTopRef} />

                <Group justify="space-between" align="flex-end" wrap="wrap">
                    <div>
                        <Title order={2}>Available Flights</Title>
                        <Text size="sm" c="dimmed">
                            Browse scheduled departures, check live seat availability, and book your seat.
                        </Text>
                    </div>

                    <Badge size="lg" variant="light" color="blue">
                        {totalItems} {totalItems === 1 ? 'flight' : 'flights'}
                    </Badge>
                </Group>

                {/* Филтри */}
                <Card withBorder radius="md" padding="md">
                    <Grid gap="md" align="flex-end">
                        <Grid.Col span={{ base: 12, sm: 6, md: 4 }}>
                            <TextInput
                                label="Search Flight"
                                placeholder="Flight number or airport code..."
                                leftSection={<IconSearch size={16} />}
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.currentTarget.value)}
                                radius="md"
                            />
                        </Grid.Col>

                        <Grid.Col span={{ base: 12, sm: 6, md: 3 }}>
                            <Select
                                label="From"
                                placeholder="All origins"
                                data={originOptions}
                                value={originFilter}
                                onChange={setOriginFilter}
                                clearable
                                searchable
                                radius="md"
                            />
                        </Grid.Col>

                        <Grid.Col span={{ base: 12, sm: 6, md: 3 }}>
                            <Select
                                label="To"
                                placeholder="All destinations"
                                data={destinationOptions}
                                value={destinationFilter}
                                onChange={setDestinationFilter}
                                clearable
                                searchable
                                radius="md"
                            />
                        </Grid.Col>

                        <Grid.Col span={{ base: 12, sm: 6, md: 2 }}>
                            <Button
                                variant="subtle"
                                color="gray"
                                fullWidth
                                radius="md"
                                onClick={() => {
                                    setSearchQuery('');
                                    setOriginFilter(null);
                                    setDestinationFilter(null);
                                }}
                            >
                                Reset
                            </Button>
                        </Grid.Col>
                    </Grid>
                </Card>

                {error && (
                    <Alert icon={<IconAlertCircle size={16} />} color="red" radius="md">
                        {error}
                    </Alert>
                )}

                {loading ? (
                    <Group justify="center" py="xl">
                        <Loader size="md" />
                        <Text size="sm" c="dimmed">
                            Loading flights...
                        </Text>
                    </Group>
                ) : paginatedFlights.length === 0 ? (
                    <Card withBorder radius="md" padding="xl">
                        <Stack align="center" gap="xs">
                            <IconPlaneDeparture size={32} stroke={1.5} />
                            <Text fw={600}>No flights match your criteria</Text>
                            <Text size="sm" c="dimmed">
                                Try clearing or changing your search filters.
                            </Text>
                        </Stack>
                    </Card>
                ) : (
                    <>
                        <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="md">
                            {paginatedFlights.map((flight) => (
                                <Card
                                    key={flight.id}
                                    withBorder
                                    radius="lg"
                                    padding="lg"
                                    style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}
                                >
                                    <Stack gap="sm">
                                        <Group justify="space-between" align="center">
                                            <Badge variant="filled" color="blue" radius="sm">
                                                {flight.flightNumber}
                                            </Badge>
                                            <Text fw={700} size="lg">
                                                {Number(flight.ticketPrice).toFixed(2)} €
                                            </Text>
                                        </Group>

                                        <Group gap="xs" align="center" mt={4}>
                                            <Text fw={700} size="xl">
                                                {flight.departureAirport}
                                            </Text>
                                            <IconArrowRight size={18} />
                                            <Text fw={700} size="xl">
                                                {flight.arrivalAirport}
                                            </Text>
                                        </Group>

                                        <Stack gap={2}>
                                            <Text size="xs" c="dimmed">
                                                Departure:{' '}
                                                <Text span fw={500}>
                                                    {new Date(flight.departureTime).toLocaleString('en-GB')}
                                                </Text>
                                            </Text>
                                            {flight.departureTime && (
                                                <Text size="xs" c="dimmed">
                                                    Arrival:{' '}
                                                    <Text span fw={500}>
                                                        {new Date(flight.departureTime).toLocaleString('en-GB')}
                                                    </Text>
                                                </Text>
                                            )}
                                        </Stack>
                                    </Stack>

                                    <Button
                                        mt="lg"
                                        fullWidth
                                        radius="md"
                                        leftSection={<IconTicket size={16} />}
                                        onClick={() => handleOpenBookingModal(flight)}
                                    >
                                        Select Seat & Book
                                    </Button>
                                </Card>
                            ))}
                        </SimpleGrid>

                        {/* Пагинация */}
                        {totalItems > PAGE_SIZE && (
                            <Group justify="space-between" align="center" mt="md" wrap="wrap">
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
            </Stack>

            <PassengerBookTicketModal
                opened={modalOpened}
                flight={selectedFlight}
                loading={bookingLoading}
                onClose={() => setModalOpened(false)}
                onConfirmBook={handleConfirmBook}
            />
        </Container>
    );
}