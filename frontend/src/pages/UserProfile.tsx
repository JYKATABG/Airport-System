// frontend/src/features/profile/pages/UserProfilePage.tsx
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    Avatar,
    Badge,
    Button,
    Card,
    Container,
    Divider,
    Grid,
    Group,
    Paper,
    Stack,
    Text,
    TextInput,
    Title,
} from '@mantine/core';
import { useForm } from '@mantine/form';
import { notifications } from '@mantine/notifications';
import {
    IconDeviceFloppy,
    IconMapPin,
    IconPhone,
    IconPhoto,
    IconShieldLock,
    IconUser,
} from '@tabler/icons-react';
import { useAuth } from '../auth/AuthContext';
import { MyTicketsSection } from '../features/tickets/components/MyTicketsSection';
import { updateCurrentUserProfile } from '../api/profileApi';

export interface UserProfileUpdateDto {
    fullName: string;
    profilePicture: string;
    address: string;
    phoneNumber: string;
}

export function UserProfilePage() {
    const navigate = useNavigate();
    const [saving, setSaving] = useState(false);

    const auth = useAuth() as {
        isAdmin: boolean;
        user?: {
            id?: number;
            username?: string;
            email?: string;
            role?: string;
            fullName?: string | null;
            profilePicture?: string | null;
            address?: string | null;
            phoneNumber?: string | null;
        } | null;
        updateProfile?: (dto: UserProfileUpdateDto) => Promise<void> | void;
    };

    const { user, isAdmin, updateProfile } = auth;
    const roleName = isAdmin || user?.role === 'Admin' ? 'Admin' : 'User';

    const form = useForm<UserProfileUpdateDto>({
        initialValues: {
            fullName: user?.fullName ?? '',
            profilePicture: user?.profilePicture ?? '',
            address: user?.address ?? '',
            phoneNumber: user?.phoneNumber ?? '',
        },
        validate: {
            fullName: (v) =>
                v.trim().length > 0 && v.trim().length < 2
                    ? 'Full name must be at least 2 characters.'
                    : null,
            phoneNumber: (v) =>
                v.trim().length > 0 && !/^[+0-9\s()-]{6,20}$/.test(v.trim())
                    ? 'Enter a valid phone number.'
                    : null,
        },
    });

    useEffect(() => {
        form.setValues({
            fullName: user?.fullName ?? '',
            profilePicture: user?.profilePicture ?? '',
            address: user?.address ?? '',
            phoneNumber: user?.phoneNumber ?? '',
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [user]);

    const displayName =
        form.values.fullName.trim() || user?.username || (roleName === 'Admin' ? 'Administrator' : 'User');
    const initials =
        displayName
            .split(' ')
            .filter(Boolean)
            .slice(0, 2)
            .map((part) => part[0]?.toUpperCase())
            .join('') || 'U';

    const handleSubmit = async (values: UserProfileUpdateDto) => {
        setSaving(true);
        try {
            const cleaned: UserProfileUpdateDto = {
                fullName: values.fullName.trim(),
                profilePicture: values.profilePicture.trim(),
                address: values.address.trim(),
                phoneNumber: values.phoneNumber.trim(),
            };

            const savedUser = await updateCurrentUserProfile(cleaned);
            await updateProfile?.(cleaned);

            const rawUser = localStorage.getItem('user');
            if (rawUser) {
                const parsed = JSON.parse(rawUser);
                localStorage.setItem(
                    'user',
                    JSON.stringify({ ...parsed, ...cleaned, ...savedUser })
                );
            }

            notifications.show({
                title: 'Profile Updated',
                message: 'Your changes have been saved to the database.',
                color: 'green',
            });
        } catch (err) {
            notifications.show({
                title: 'Update Failed',
                message:
                    err instanceof Error ? err.message : 'Could not save profile changes.',
                color: 'red',
            });
        } finally {
            setSaving(false);
        }
    };

    return (
        <Container size="lg" px={0}>
            <Title order={2} mb="md">
                Profile & Account Settings
            </Title>

            <Grid gap="lg">
                <Grid.Col span={{ base: 12, md: 4 }}>
                    <Card withBorder radius="md" padding="lg">
                        <Stack align="center" gap="xs" ta="center">
                            <Avatar
                                src={form.values.profilePicture.trim() || undefined}
                                size={84}
                                radius="xl"
                                color={roleName === 'Admin' ? 'grape' : 'blue'}
                            >
                                {initials}
                            </Avatar>

                            <Text fw={700} size="lg" mt="xs">
                                {displayName}
                            </Text>

                            {user?.username && (
                                <Text size="xs" c="dimmed">
                                    @{user.username}
                                </Text>
                            )}

                            {user?.email && (
                                <Text size="sm" c="dimmed">
                                    {user.email}
                                </Text>
                            )}

                            <Badge
                                mt={4}
                                variant="light"
                                color={roleName === 'Admin' ? 'grape' : 'blue'}
                            >
                                Role: {roleName}
                            </Badge>
                        </Stack>

                        {roleName === 'Admin' && (
                            <>
                                <Divider my="md" />
                                <Paper p="sm" radius="md" bg="var(--mantine-color-grape-0)">
                                    <Stack gap="xs">
                                        <Group gap="xs">
                                            <IconShieldLock size={18} color="var(--mantine-color-grape-7)" />
                                            <Text size="sm" fw={700}>
                                                Admin Panel Access
                                            </Text>
                                        </Group>
                                        <Text size="xs" c="dimmed">
                                            Manage flights, aircrafts, tickets, and maintenance logs.
                                        </Text>
                                        <Button
                                            size="xs"
                                            color="grape"
                                            onClick={() => navigate('/flights')}
                                        >
                                            Open Admin Panel
                                        </Button>
                                    </Stack>
                                </Paper>
                            </>
                        )}
                    </Card>
                </Grid.Col>

                <Grid.Col span={{ base: 12, md: 8 }}>
                    <Card withBorder radius="md" padding="lg">
                        <Title order={4} mb="md">
                            Personal Details
                        </Title>

                        <form onSubmit={form.onSubmit(handleSubmit)}>
                            <Stack gap="sm">
                                <TextInput
                                    label="Full Name"
                                    placeholder="Enter your full name"
                                    leftSection={<IconUser size={16} />}
                                    {...form.getInputProps('fullName')}
                                />

                                <TextInput
                                    label="Profile Picture URL"
                                    placeholder="https://example.com/avatar.jpg"
                                    leftSection={<IconPhoto size={16} />}
                                    {...form.getInputProps('profilePicture')}
                                />

                                <TextInput
                                    label="Phone Number"
                                    placeholder="+359 88 123 4567"
                                    leftSection={<IconPhone size={16} />}
                                    {...form.getInputProps('phoneNumber')}
                                />

                                <TextInput
                                    label="Address"
                                    placeholder="City, Street, Number"
                                    leftSection={<IconMapPin size={16} />}
                                    {...form.getInputProps('address')}
                                />

                                <Group justify="flex-end" mt="md">
                                    <Button
                                        type="submit"
                                        loading={saving}
                                        leftSection={<IconDeviceFloppy size={16} />}
                                    >
                                        Save Profile
                                    </Button>
                                </Group>
                            </Stack>
                        </form>
                    </Card>
                </Grid.Col>
            </Grid>

            <Divider my="xl" />

            <Stack gap="md">
                <Title order={3}>My Tickets & Flights</Title>
                <MyTicketsSection />
            </Stack>
        </Container>
    );
}