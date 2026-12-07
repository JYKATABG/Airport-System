import { useMemo, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
    ActionIcon,
    AppShell,
    Avatar,
    Badge,
    Box,
    Burger,
    Button,
    Divider,
    Group,
    NavLink,
    Paper,
    ScrollArea,
    Stack,
    Text,
    Tooltip,
    UnstyledButton,
    useComputedColorScheme,
    useMantineColorScheme,
} from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import {
    IconCalendarEvent,
    IconHome,
    IconLogin,
    IconLogout,
    IconMoon,
    IconPhone,
    IconPlane,
    IconShieldLock,
    IconSun,
    IconTicket,
    IconTool,
    IconUserCog,
} from '@tabler/icons-react';
import { useAuth } from '../auth/AuthContext';

export type AppRole = 'User' | 'Admin';

export interface NavItemConfig {
    label: string;
    to: string;
    icon: typeof IconHome;
    adminOnly?: boolean;
    disabled?: boolean;
}

const PUBLIC_NAV_ITEMS: NavItemConfig[] = [
    { label: 'Home', to: '/', icon: IconHome },
    { label: 'Contacts', to: '/contacts', icon: IconPhone },
];

const ADMIN_NAV_ITEMS: NavItemConfig[] = [
    {
        label: 'Aircrafts',
        to: '/aircrafts',
        icon: IconPlane,
        adminOnly: true,
    },
    {
        label: 'Flight Schedules',
        to: '/flights',
        icon: IconCalendarEvent,
        adminOnly: true,
    },
    {
        label: 'Maintenance Logs',
        to: '/maintenance',
        icon: IconTool,
        adminOnly: true,
    },
    {
        label: 'Tickets',
        to: '/tickets',
        icon: IconTicket,
        adminOnly: true,
    },
];

interface AppShellLayoutProps {
    children: ReactNode;
}

export function AppShellLayout({ children }: AppShellLayoutProps) {
    const [opened, { toggle, close }] = useDisclosure();
    const location = useLocation();
    const navigate = useNavigate();

    const { setColorScheme } = useMantineColorScheme();
    const computedColorScheme = useComputedColorScheme('light', {
        getInitialValueInEffect: true,
    });
    const isDark = computedColorScheme === 'dark';

    const auth = useAuth() as {
        isAuthenticated: boolean;
        isAdmin: boolean;
        logout: () => void;
        user?: {
            username?: string;
            email?: string;
            role?: string;
            fullName?: string | null;
            profilePicture?: string | null;
        } | null;
    };

    const { isAuthenticated, isAdmin, logout, user } = auth;

    const roleName: AppRole =
        isAdmin || user?.role === 'Admin' ? 'Admin' : 'User';
    const displayName =
        user?.fullName?.trim() ||
        user?.username ||
        (isAdmin ? 'Administrator' : 'Passenger');
    const displayEmail = user?.email || '';
    const initials =
        displayName
            .split(' ')
            .filter(Boolean)
            .slice(0, 2)
            .map((part) => part[0]?.toUpperCase())
            .join('') || 'U';

    const navItems = useMemo(() => {
        if (!isAuthenticated || roleName !== 'Admin') {
            return PUBLIC_NAV_ITEMS;
        }
        return [...PUBLIC_NAV_ITEMS, ...ADMIN_NAV_ITEMS];
    }, [isAuthenticated, roleName]);

    const handleNavigate = (to: string, disabled?: boolean) => {
        if (disabled) return;
        navigate(to);
        close();
    };

    const handleLogout = () => {
        logout();
        close();
        navigate('/');
    };

    const toggleTheme = () => {
        setColorScheme(isDark ? 'light' : 'dark');
    };

    return (
        <AppShell
            header={{ height: 68 }}
            navbar={{
                width: 264,
                breakpoint: 'sm',
                collapsed: { mobile: !opened },
            }}
            padding="lg"
            styles={{
                main: {
                    backgroundColor: isDark
                        ? 'var(--mantine-color-dark-8)'
                        : 'var(--mantine-color-gray-0)',
                    transition: 'background-color 200ms ease',
                },
                header: {
                    backgroundColor: isDark
                        ? 'rgba(20, 21, 23, 0.84)'
                        : 'rgba(255, 255, 255, 0.86)',
                    backdropFilter: 'blur(12px)',
                    borderBottom: `1px solid ${isDark ? 'var(--mantine-color-dark-5)' : 'var(--mantine-color-gray-2)'
                        }`,
                    transition: 'background-color 200ms ease, border-color 200ms ease',
                },
                navbar: {
                    backgroundColor: isDark
                        ? 'var(--mantine-color-dark-7)'
                        : 'var(--mantine-color-white)',
                    borderRight: `1px solid ${isDark ? 'var(--mantine-color-dark-5)' : 'var(--mantine-color-gray-2)'
                        }`,
                    transition: 'background-color 200ms ease, border-color 200ms ease',
                },
            }}
        >
            <AppShell.Header>
                <Group h="100%" px="lg" justify="space-between">
                    <Group gap="sm">
                        <Burger
                            opened={opened}
                            onClick={toggle}
                            hiddenFrom="sm"
                            size="sm"
                            aria-label="Toggle navigation"
                        />
                        <UnstyledButton
                            onClick={() => handleNavigate('/')}
                            style={{ borderRadius: 'var(--mantine-radius-md)' }}
                        >
                            <Group gap="sm">
                                <Box
                                    p={8}
                                    className="skyport-float"
                                    style={{
                                        borderRadius: 12,
                                        background:
                                            'linear-gradient(135deg, var(--mantine-color-blue-6), var(--mantine-color-cyan-5))',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                    }}
                                >
                                    <IconPlane size={20} color="white" stroke={2} />
                                </Box>
                                <Stack gap={0}>
                                    <Text fw={800} size="md" style={{ letterSpacing: '-0.02em' }}>
                                        SKYPORT
                                    </Text>
                                    <Text size="10px" fw={600} c="dimmed" tt="uppercase">
                                        International Hub
                                    </Text>
                                </Stack>
                            </Group>
                        </UnstyledButton>
                    </Group>

                    <Group gap="sm">
                        <Tooltip
                            label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
                            withArrow
                        >
                            <ActionIcon
                                variant="default"
                                size="lg"
                                radius="md"
                                aria-label="Toggle color scheme"
                                onClick={toggleTheme}
                                style={{ transition: 'transform 180ms ease' }}
                            >
                                {isDark ? (
                                    <IconSun size={18} color="var(--mantine-color-yellow-4)" />
                                ) : (
                                    <IconMoon size={18} color="var(--mantine-color-blue-7)" />
                                )}
                            </ActionIcon>
                        </Tooltip>

                        {isAuthenticated ? (
                            <>
                                {roleName === 'Admin' && (
                                    <Button
                                        variant="light"
                                        color="grape"
                                        size="xs"
                                        radius="md"
                                        visibleFrom="md"
                                        leftSection={<IconShieldLock size={15} />}
                                        onClick={() => handleNavigate('/flights')}
                                    >
                                        Admin Panel
                                    </Button>
                                )}

                                <UnstyledButton
                                    onClick={() => handleNavigate('/profile')}
                                    className="skyport-flight-card"
                                    style={{
                                        padding: '5px 10px',
                                        borderRadius: 'var(--mantine-radius-md)',
                                        border: `1px solid ${isDark
                                            ? 'var(--mantine-color-dark-4)'
                                            : 'var(--mantine-color-gray-2)'
                                            }`,
                                        backgroundColor: isDark
                                            ? 'var(--mantine-color-dark-6)'
                                            : 'var(--mantine-color-gray-0)',
                                    }}
                                >
                                    <Group gap="xs">
                                        <Avatar
                                            src={user?.profilePicture || undefined}
                                            size="sm"
                                            radius="xl"
                                            color={roleName === 'Admin' ? 'grape' : 'blue'}
                                        >
                                            {initials}
                                        </Avatar>
                                        <Stack gap={0} visibleFrom="xs">
                                            <Group gap={6}>
                                                <Text size="xs" fw={700} lh={1.2}>
                                                    {displayName}
                                                </Text>
                                                <Badge
                                                    size="xs"
                                                    variant="light"
                                                    color={roleName === 'Admin' ? 'grape' : 'blue'}
                                                >
                                                    {roleName}
                                                </Badge>
                                            </Group>
                                            {displayEmail && (
                                                <Text size="11px" c="dimmed" lh={1.2}>
                                                    {displayEmail}
                                                </Text>
                                            )}
                                        </Stack>
                                    </Group>
                                </UnstyledButton>

                                <Tooltip label="Sign Out" withArrow>
                                    <ActionIcon
                                        variant="subtle"
                                        color="gray"
                                        size="lg"
                                        radius="md"
                                        aria-label="Sign out"
                                        onClick={handleLogout}
                                    >
                                        <IconLogout size={17} />
                                    </ActionIcon>
                                </Tooltip>
                            </>
                        ) : (
                            <Button
                                variant="filled"
                                radius="md"
                                size="sm"
                                leftSection={<IconLogin size={16} />}
                                onClick={() => handleNavigate('/login')}
                            >
                                Sign In
                            </Button>
                        )}
                    </Group>
                </Group>
            </AppShell.Header>

            <AppShell.Navbar p="md">
                <AppShell.Section grow component={ScrollArea}>
                    <Stack gap={6} className="skyport-enter">
                        <Text
                            size="11px"
                            fw={700}
                            tt="uppercase"
                            c="dimmed"
                            px="xs"
                            style={{ letterSpacing: '0.06em' }}
                        >
                            Passenger Menu
                        </Text>

                        {PUBLIC_NAV_ITEMS.map((item) => {
                            const Icon = item.icon;
                            const isActive =
                                item.to === '/'
                                    ? location.pathname === '/'
                                    : location.pathname.startsWith(item.to);

                            return (
                                <NavLink
                                    key={item.to}
                                    label={item.label}
                                    leftSection={<Icon size={18} stroke={1.8} />}
                                    active={isActive}
                                    disabled={Boolean(item.disabled)}
                                    onClick={() => handleNavigate(item.to, item.disabled)}
                                    style={{
                                        borderRadius: 'var(--mantine-radius-md)',
                                        transition: 'background-color 150ms ease, transform 150ms ease',
                                    }}
                                />
                            );
                        })}

                        {isAuthenticated && roleName === 'Admin' && (
                            <>
                                <Divider my="xs" />
                                <Text
                                    size="11px"
                                    fw={700}
                                    tt="uppercase"
                                    c="dimmed"
                                    px="xs"
                                    style={{ letterSpacing: '0.06em' }}
                                >
                                    Admin Panel
                                </Text>
                                {ADMIN_NAV_ITEMS.map((item) => {
                                    const Icon = item.icon;
                                    const isActive = location.pathname.startsWith(item.to);

                                    return (
                                        <NavLink
                                            key={item.to}
                                            label={item.label}
                                            leftSection={<Icon size={18} stroke={1.8} />}
                                            active={isActive}
                                            disabled={Boolean(item.disabled)}
                                            onClick={() => handleNavigate(item.to, item.disabled)}
                                            style={{
                                                borderRadius: 'var(--mantine-radius-md)',
                                                transition:
                                                    'background-color 150ms ease, transform 150ms ease',
                                            }}
                                        />
                                    );
                                })}
                            </>
                        )}

                        {isAuthenticated && (
                            <>
                                <Divider my="xs" />
                                <NavLink
                                    label="Profile & Settings"
                                    leftSection={<IconUserCog size={18} stroke={1.8} />}
                                    active={location.pathname.startsWith('/profile')}
                                    onClick={() => handleNavigate('/profile')}
                                    style={{
                                        borderRadius: 'var(--mantine-radius-md)',
                                        transition: 'background-color 150ms ease, transform 150ms ease',
                                    }}
                                />
                            </>
                        )}
                    </Stack>
                </AppShell.Section>

                <AppShell.Section pt="sm">
                    <Paper
                        p="sm"
                        radius="md"
                        withBorder
                        style={{
                            backgroundColor: isDark
                                ? 'var(--mantine-color-dark-6)'
                                : 'var(--mantine-color-gray-0)',
                            transition: 'background-color 200ms ease',
                        }}
                    >
                        <Group justify="space-between">
                            <Text size="xs" fw={600}>
                                {roleName === 'Admin' ? 'Operations Mode' : 'Passenger Mode'}
                            </Text>
                            <Badge
                                size="xs"
                                variant="light"
                                color="teal"
                                leftSection={<span className="skyport-live-dot" />}
                            >
                                Live
                            </Badge>
                        </Group>
                        <Text size="11px" c="dimmed" mt={2}>
                            {navItems.length} active views
                        </Text>
                    </Paper>
                </AppShell.Section>
            </AppShell.Navbar>

            <AppShell.Main>
                <Box key={location.pathname} className="skyport-enter">
                    {children}
                </Box>
            </AppShell.Main>
        </AppShell>
    );
}