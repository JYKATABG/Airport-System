import {
    AppShell,
    Badge,
    Burger,
    Button,
    Group,
    NavLink,
    Title,
} from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import {
    IconCalendarTime,
    IconLogin,
    IconLogout,
    IconPlane,
    IconTicket,
    IconTool,
    type Icon,
} from '@tabler/icons-react';
import { NavLink as RouterNavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth, type UserRole } from '../auth/AuthContext';

interface NavItemConfig {
    label: string;
    to: string;
    icon: Icon;
    roles: Array<Exclude<UserRole, 'Guest'>>;
    disabled?: boolean;
}

const NAV_ITEMS: NavItemConfig[] = [
    {
        label: 'Самолети',
        to: '/aircrafts',
        icon: IconPlane,
        roles: ['User', 'Admin'],
    },
    {
        label: 'Полети (скоро)',
        to: '/flights',
        icon: IconCalendarTime,
        roles: ['User', 'Admin'],
        disabled: true,
    },
    {
        label: 'Поддръжка (скоро)',
        to: '/maintenance',
        icon: IconTool,
        roles: ['Admin'],
        disabled: true,
    },
    {
        label: 'Билети (скоро)',
        to: '/tickets',
        icon: IconTicket,
        roles: ['User', 'Admin'],
        disabled: true,
    },
];

export function AppShellLayout() {
    const [opened, { toggle, close }] = useDisclosure();
    const { role, username, isAuthenticated, logout } = useAuth();
    const location = useLocation();
    const navigate = useNavigate();

    const handleLogout = () => {
        logout();
        close();
        navigate('/auth', { replace: true });
    };

    const visibleNavItems =
        role === 'Guest'
            ? []
            : NAV_ITEMS.filter((item) => item.roles.includes(role));

    return (
        <AppShell
            header={{ height: 60 }}
            navbar={{ width: 250, breakpoint: 'sm', collapsed: { mobile: !opened } }}
            padding="md"
        >
            <AppShell.Header>
                <Group h="100%" px="md" justify="space-between">
                    <Group>
                        <Burger opened={opened} onClick={toggle} hiddenFrom="sm" size="sm" />
                        <IconPlane size={24} />
                        <Title order={4}>Airport System</Title>
                    </Group>

                    <Group gap="xs">
                        <Badge
                            color={role === 'Admin' ? 'blue' : role === 'User' ? 'teal' : 'gray'}
                            variant="light"
                        >
                            {username ? `${username} (${role})` : `Роля: ${role}`}
                        </Badge>

                        {!isAuthenticated ? (
                            <Button
                                size="xs"
                                leftSection={<IconLogin size={14} />}
                                onClick={() => navigate('/auth')}
                            >
                                Вход / Регистрация
                            </Button>
                        ) : (
                            <Button
                                size="xs"
                                variant="subtle"
                                color="red"
                                leftSection={<IconLogout size={14} />}
                                onClick={handleLogout}
                            >
                                Изход
                            </Button>
                        )}
                    </Group>
                </Group>
            </AppShell.Header>

            <AppShell.Navbar p="xs">
                {visibleNavItems.map((item) => {
                    const IconComponent = item.icon;
                    return (
                        <NavLink
                            key={item.to}
                            component={RouterNavLink}
                            to={item.to}
                            label={item.label}
                            leftSection={<IconComponent size={18} />}
                            active={!item.disabled && location.pathname.startsWith(item.to)}
                            disabled={item.disabled}
                            onClick={close}
                        />
                    );
                })}
            </AppShell.Navbar>

            <AppShell.Main>
                <Outlet />
            </AppShell.Main>
        </AppShell>
    );
}