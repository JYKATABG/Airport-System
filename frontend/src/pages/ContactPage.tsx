import {
    Box,
    Button,
    Card,
    Container,
    Grid,
    Group,
    Select,
    Stack,
    Text,
    Textarea,
    TextInput,
    Title,
    useComputedColorScheme,
} from '@mantine/core';
import { useForm } from '@mantine/form';
import { notifications } from '@mantine/notifications';
import {
    IconClock,
    IconHeadset,
    IconMail,
    IconMapPin,
    IconPhone,
    IconSend,
} from '@tabler/icons-react';

const TOPIC_OPTIONS = [
    { value: 'booking', label: 'Ticket Booking & Seat Change' },
    { value: 'baggage', label: 'Baggage & Lost Property' },
    { value: 'flight-status', label: 'Flight Status & Delays' },
    { value: 'general', label: 'General Airport Inquiry' },
];

export function ContactsPage() {
    const computedColorScheme = useComputedColorScheme('light', {
        getInitialValueInEffect: true,
    });
    const isDark = computedColorScheme === 'dark';

    const form = useForm({
        initialValues: {
            fullName: '',
            email: '',
            topic: 'booking',
            message: '',
        },
        validate: {
            fullName: (v) =>
                v.trim().length < 2
                    ? 'Please enter your full name (at least 2 characters).'
                    : null,
            email: (v) =>
                !/^\S+@\S+\.\S+$/.test(v.trim())
                    ? 'Please enter a valid email address.'
                    : null,
            message: (v) =>
                v.trim().length < 10
                    ? 'Please enter a message (at least 10 characters).'
                    : null,
        },
    });

    const handleSubmit = (values: typeof form.values) => {
        notifications.show({
            title: 'Inquiry Sent',
            message: `Thanks, ${values.fullName.trim()}. Our team will follow up at ${values.email.trim()}.`,
            color: 'green',
        });
        form.reset();
    };

    const iconBoxStyle = {
        width: 38,
        height: 38,
        borderRadius: 10,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: isDark
            ? 'rgba(34, 139, 230, 0.16)'
            : 'var(--mantine-color-blue-0)',
        color: 'var(--mantine-color-blue-6)',
        flexShrink: 0,
    } as const;

    return (
        <Container size="lg" px={0}>
            <Stack gap={6} mb="xl" className="skyport-enter">
                <Text
                    size="xs"
                    fw={700}
                    tt="uppercase"
                    c="blue"
                    style={{ letterSpacing: '0.06em' }}
                >
                    Support & Information
                </Text>
                <Title order={1} fw={800} style={{ letterSpacing: '-0.025em' }}>
                    Contact SkyPort
                </Title>
                <Text c="dimmed" maw={600}>
                    Questions about bookings, luggage, or terminal services? Send us a note or
                    reach our passenger desk directly.
                </Text>
            </Stack>

            <Grid gap="lg">
                <Grid.Col span={{ base: 12, md: 7 }}>
                    <Card
                        withBorder
                        radius={16}
                        padding="xl"
                        className="skyport-enter-stagger skyport-flight-card"
                        style={{ animationDelay: '60ms' }}
                    >
                        <Title order={3} fw={700} mb="md">
                            Send a Message
                        </Title>

                        <form onSubmit={form.onSubmit(handleSubmit)}>
                            <Stack gap="sm">
                                <TextInput
                                    label="Full Name"
                                    placeholder="Elena Dimitrova"
                                    radius="md"
                                    required
                                    {...form.getInputProps('fullName')}
                                />

                                <TextInput
                                    type="email"
                                    label="Email Address"
                                    placeholder="elena@example.com"
                                    radius="md"
                                    required
                                    {...form.getInputProps('email')}
                                />

                                <Select
                                    label="Topic"
                                    data={TOPIC_OPTIONS}
                                    radius="md"
                                    {...form.getInputProps('topic')}
                                />

                                <Textarea
                                    label="Message"
                                    placeholder="How can our passenger support team assist you?"
                                    minRows={4}
                                    radius="md"
                                    required
                                    {...form.getInputProps('message')}
                                />

                                <Group justify="flex-end" mt="xs">
                                    <Button
                                        type="submit"
                                        radius="md"
                                        leftSection={<IconSend size={16} />}
                                    >
                                        Send Inquiry
                                    </Button>
                                </Group>
                            </Stack>
                        </form>
                    </Card>
                </Grid.Col>

                <Grid.Col span={{ base: 12, md: 5 }}>
                    <Stack
                        gap="md"
                        className="skyport-enter-stagger"
                        style={{ animationDelay: '130ms' }}
                    >
                        <Card withBorder radius={16} padding="lg" className="skyport-flight-card">
                            <Group align="flex-start" gap="md">
                                <Box style={iconBoxStyle}>
                                    <IconMapPin size={20} />
                                </Box>
                                <Box>
                                    <Text fw={700}>Terminal Address</Text>
                                    <Text size="sm" c="dimmed" mt={2} lh={1.5}>
                                        SkyPort International Terminal 1, Aviation Boulevard 100
                                    </Text>
                                </Box>
                            </Group>
                        </Card>

                        <Card withBorder radius={16} padding="lg" className="skyport-flight-card">
                            <Group align="flex-start" gap="md">
                                <Box style={iconBoxStyle}>
                                    <IconPhone size={20} />
                                </Box>
                                <Box>
                                    <Text fw={700}>Passenger Helpline</Text>
                                    <Text size="sm" c="dimmed" mt={2}>
                                        +359 2 937 2211
                                    </Text>
                                </Box>
                            </Group>
                        </Card>

                        <Card withBorder radius={16} padding="lg" className="skyport-flight-card">
                            <Group align="flex-start" gap="md">
                                <Box style={iconBoxStyle}>
                                    <IconMail size={20} />
                                </Box>
                                <Box>
                                    <Text fw={700}>Support Email</Text>
                                    <Text size="sm" c="dimmed" mt={2}>
                                        support@skyport-air.example
                                    </Text>
                                </Box>
                            </Group>
                        </Card>

                        <Card withBorder radius={16} padding="lg" className="skyport-flight-card">
                            <Group align="flex-start" gap="md">
                                <Box style={iconBoxStyle}>
                                    <IconClock size={20} />
                                </Box>
                                <Box>
                                    <Text fw={700}>Desk Hours</Text>
                                    <Text size="sm" c="dimmed" mt={2}>
                                        Daily · 05:00 – 23:30 (24/7 urgent flight desk)
                                    </Text>
                                </Box>
                            </Group>
                        </Card>

                        <Card withBorder radius={16} padding="lg" className="skyport-flight-card">
                            <Group align="flex-start" gap="md">
                                <Box style={iconBoxStyle}>
                                    <IconHeadset size={20} />
                                </Box>
                                <Box>
                                    <Text fw={700}>Special Assistance</Text>
                                    <Text size="sm" c="dimmed" mt={2} lh={1.5}>
                                        Request mobility or unaccompanied minor support at least 24 hours
                                        before departure.
                                    </Text>
                                </Box>
                            </Group>
                        </Card>
                    </Stack>
                </Grid.Col>
            </Grid>
        </Container>
    );
}